import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { Product, User, VendorProfile } from '../src/models';
import { clearTestDb, startTestDb, stopTestDb } from './testDb';

const app = createApp();

describe('Order Lifecycle, Stock Integrity & Duplicate Prevention', () => {
  beforeAll(async () => {
    await startTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  async function setupMarketplace() {
    const passwordHash = await bcrypt.hash('Password1', 10);
    const vendorUser = await User.create({
      name: 'Vendor A',
      email: 'va@test.com',
      passwordHash,
      role: 'VENDOR',
      status: 'ACTIVE',
    });
    const vendor = await VendorProfile.create({
      userId: vendorUser._id,
      businessName: 'Vendor A Orchards',
      ownerName: 'Vendor A',
      businessAddress: '1 Farm St',
      city: 'Vizag',
      state: 'AP',
      pincode: '530001',
      approvalStatus: 'APPROVED',
    });
    const customerUser = await User.create({
      name: 'Customer A',
      email: 'ca@test.com',
      passwordHash,
      role: 'CUSTOMER',
      status: 'ACTIVE',
    });

    const product = await Product.create({
      vendorId: vendor._id,
      ownerUserId: vendorUser._id,
      name: 'Shimla Apple',
      slug: 'shimla-apple-1',
      description: 'Crisp apples for order tests',
      category: 'Orchard',
      unit: 'kg',
      pricePerUnit: 150,
      discountPercent: 0,
      availableQuantity: 10,
      lowStockThreshold: 3,
      isAvailable: true,
    });

    const custLogin = await request(app).post('/api/auth/login').send({
      email: 'ca@test.com',
      password: 'Password1',
    });
    const vendorLogin = await request(app).post('/api/auth/login').send({
      email: 'va@test.com',
      password: 'Password1',
    });

    return {
      customerToken: custLogin.body.data.token as string,
      vendorToken: vendorLogin.body.data.token as string,
      productId: product._id.toString(),
      customerId: customerUser._id.toString(),
    };
  }

  const deliveryAddress = {
    fullName: 'Customer A',
    phone: '9876543210',
    street: '42 Green Street',
    city: 'Vizag',
    state: 'AP',
    pincode: '530001',
  };

  it('creates order with server-calculated totals, deducts stock, and prevents duplicates', async () => {
    const { customerToken, productId } = await setupMarketplace();

    // Send 2 requests with the same idempotencyKey
    const payload = {
      items: [{ productId, quantity: 2 }],
      deliveryAddress,
      paymentMethod: 'SIMULATED_ONLINE',
      idempotencyKey: 'idem-order-123456',
      clearCart: false,
    };

    const res1 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(payload);
    expect(res1.status).toBe(201);
    expect(res1.body.data[0].subtotal).toBe(300);
    expect(res1.body.data[0].deliveryFee).toBe(40);
    expect(res1.body.data[0].totalAmount).toBe(340);

    // Duplicate request returns 200 without deducting stock a second time
    const res2 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(payload);
    expect(res2.status).toBe(200);

    const prod = await Product.findById(productId);
    expect(prod?.availableQuantity).toBe(8);
  });

  it('rejects orders exceeding available stock', async () => {
    const { customerToken, productId } = await setupMarketplace();

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId, quantity: 25 }],
        deliveryAddress,
        paymentMethod: 'COD',
      });
    expect(res.status).toBe(409);
  });

  it('restores stock exactly once when an order is cancelled', async () => {
    const { customerToken, productId } = await setupMarketplace();

    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId, quantity: 4 }],
        deliveryAddress,
        paymentMethod: 'SIMULATED_ONLINE',
      });
    const orderId = createRes.body.data[0]._id;

    expect((await Product.findById(productId))?.availableQuantity).toBe(6);

    const cancel1 = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Ordered wrong quantity' });
    expect(cancel1.status).toBe(200);
    expect(cancel1.body.data.status).toBe('REFUND_SIMULATED');
    expect((await Product.findById(productId))?.availableQuantity).toBe(10);

    // Second cancel call is rejected and cannot double-restore stock
    const cancel2 = await request(app)
      .post(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Double cancel attempt' });
    expect(cancel2.status).toBe(409);
    expect((await Product.findById(productId))?.availableQuantity).toBe(10);
  });
});
