import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { User } from '../src/models';
import { clearTestDb, startTestDb, stopTestDb } from './testDb';

const app = createApp();

describe('Auth, Registration, RBAC & Vendor Approval', () => {
  beforeAll(async () => {
    await startTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('registers a customer, hashes password, and blocks duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Customer',
      email: 'cust@test.com',
      password: 'Password1',
      phone: '9876543210',
      role: 'CUSTOMER',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('CUSTOMER');

    const stored = await User.findOne({ email: 'cust@test.com' }).select('+passwordHash');
    expect(stored?.passwordHash).toBeDefined();
    expect(stored?.passwordHash).not.toBe('Password1');

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Test Customer 2',
      email: 'cust@test.com',
      password: 'Password1',
      role: 'CUSTOMER',
    });
    expect(dup.status).toBe(409);
  });

  it('validates login credentials and rejects invalid passwords', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Login User',
      email: 'login@test.com',
      password: 'Password1',
      role: 'CUSTOMER',
    });

    const bad = await request(app).post('/api/auth/login').send({
      email: 'login@test.com',
      password: 'WrongPassword1',
    });
    expect(bad.status).toBe(401);

    const good = await request(app).post('/api/auth/login').send({
      email: 'login@test.com',
      password: 'Password1',
    });
    expect(good.status).toBe(200);
    expect(good.body.data.token).toBeTruthy();
  });

  it('blocks unauthenticated and unauthorized role access', async () => {
    const unauth = await request(app).get('/api/admin/dashboard');
    expect(unauth.status).toBe(401);

    const cust = await request(app).post('/api/auth/register').send({
      name: 'Buyer',
      email: 'buyer@test.com',
      password: 'Password1',
      role: 'CUSTOMER',
    });

    const forbiddenAdmin = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${cust.body.data.token}`);
    expect(forbiddenAdmin.status).toBe(403);

    const forbiddenVendor = await request(app)
      .get('/api/inventory')
      .set('Authorization', `Bearer ${cust.body.data.token}`);
    expect(forbiddenVendor.status).toBe(403);
  });

  it('requires admin approval before a registered vendor can create products', async () => {
    const vendorReg = await request(app).post('/api/auth/register').send({
      name: 'Vendor Owner',
      email: 'vendor@test.com',
      password: 'Password1',
      role: 'VENDOR',
      businessName: 'Sunrise Orchards',
      businessAddress: '12 Market Road',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
    });

    expect(vendorReg.status).toBe(201);
    const vendorToken = vendorReg.body.data.token;
    const vendorProfileId = vendorReg.body.data.user.vendorProfile._id;

    // Pending vendor cannot create product
    const blocked = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        name: 'Fresh Mango',
        description: 'Sweet Alphonso mangoes from local orchard',
        category: 'Seasonal',
        unit: 'kg',
        pricePerUnit: 200,
        availableQuantity: 20,
      });
    expect(blocked.status).toBe(403);

    // Create Admin & approve vendor
    const bcrypt = await import('bcryptjs');
    await User.create({
      name: 'Admin',
      email: 'admin@test.com',
      passwordHash: await bcrypt.default.hash('AdminPass1', 10),
      role: 'ADMIN',
      status: 'ACTIVE',
    });

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'AdminPass1',
    });

    const approveRes = await request(app)
      .patch(`/api/admin/vendors/${vendorProfileId}/approval`)
      .set('Authorization', `Bearer ${adminLogin.body.data.token}`)
      .send({ approvalStatus: 'APPROVED' });
    expect(approveRes.status).toBe(200);

    // Approved vendor can now create product
    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${vendorToken}`)
      .send({
        name: 'Fresh Mango',
        description: 'Sweet Alphonso mangoes from local orchard',
        category: 'Seasonal',
        unit: 'kg',
        pricePerUnit: 200,
        availableQuantity: 20,
      });
    expect(created.status).toBe(201);
  });
});
