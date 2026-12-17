import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { User, VendorProfile } from '../src/models';
import { clearTestDb, startTestDb, stopTestDb } from './testDb';

const app = createApp();

async function createApprovedVendor(email: string, businessName: string) {
  const user = await User.create({
    name: `${businessName} Owner`,
    email,
    passwordHash: await bcrypt.hash('Password1', 10),
    role: 'VENDOR',
    status: 'ACTIVE',
  });
  const profile = await VendorProfile.create({
    userId: user._id,
    businessName,
    ownerName: user.name,
    businessAddress: '10 Orchard Rd',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500001',
    approvalStatus: 'APPROVED',
    lowStockThreshold: 10,
    nearExpiryDaysThreshold: 3,
  });

  const login = await request(app).post('/api/auth/login').send({
    email,
    password: 'Password1',
  });
  return { token: login.body.data.token as string, vendorProfileId: profile._id.toString() };
}

describe('Products Ownership & Smart Inventory Intelligence', () => {
  beforeAll(async () => {
    await startTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  it('prevents a vendor from modifying or deleting another vendor product', async () => {
    const v1 = await createApprovedVendor('v1@test.com', 'Orchard One');
    const v2 = await createApprovedVendor('v2@test.com', 'Orchard Two');

    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${v1.token}`)
      .send({
        name: 'Organic Guava',
        description: 'Crisp pink guava directly from Orchard One',
        category: 'Orchard',
        unit: 'kg',
        pricePerUnit: 80,
        availableQuantity: 30,
      });
    expect(prodRes.status).toBe(201);
    const productId = prodRes.body.data._id;

    const editDenied = await request(app)
      .put(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${v2.token}`)
      .send({ pricePerUnit: 999 });
    expect(editDenied.status).toBe(403);

    const deleteDenied = await request(app)
      .delete(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${v2.token}`);
    expect(deleteDenied.status).toBe(403);
  });

  it('tracks batches, detects low-stock and near-expiry alerts, and records wastage', async () => {
    const vendor = await createApprovedVendor('inv@test.com', 'Smart Orchard');

    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({
        name: 'Alphonso Mango',
        description: 'Premium mango lot for batch expiry testing',
        category: 'Seasonal',
        unit: 'dozen',
        pricePerUnit: 500,
        availableQuantity: 0,
        lowStockThreshold: 12,
      });
    const productId = prodRes.body.data._id;

    const procDate = new Date(Date.now() - 2 * 86400000).toISOString();
    const nearExpiryDate = new Date(Date.now() + 2 * 86400000).toISOString();

    const batchRes = await request(app)
      .post('/api/inventory/batches')
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({
        productId,
        batchNumber: 'BATCH-MNG-01',
        quantityReceived: 10,
        procurementDate: procDate,
        expectedExpiryDate: nearExpiryDate,
        costPrice: 350,
        sellingPrice: 500,
      });
    expect(batchRes.status).toBe(201);

    const alertsRes = await request(app)
      .get('/api/inventory/alerts')
      .set('Authorization', `Bearer ${vendor.token}`);
    expect(alertsRes.status).toBe(200);
    expect(alertsRes.body.data.lowStockProducts.length).toBe(1);
    expect(alertsRes.body.data.nearExpiryRecommendations.length).toBe(1);
    expect(alertsRes.body.data.nearExpiryRecommendations[0].recommendedDiscountPercent).toBe(20);

    // Record wastage of 2 units
    const wasteRes = await request(app)
      .post('/api/inventory/wastage')
      .set('Authorization', `Bearer ${vendor.token}`)
      .send({
        productId,
        batchId: batchRes.body.data._id,
        quantity: 2,
        reason: 'Damaged in transit',
        type: 'WASTAGE',
      });
    expect(wasteRes.status).toBe(201);

    const updatedProd = await request(app).get(`/api/products/${productId}`);
    expect(updatedProd.body.data.availableQuantity).toBe(8);
  });
});
