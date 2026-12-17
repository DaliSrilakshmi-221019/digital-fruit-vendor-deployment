import mongoose, { ClientSession, Types } from 'mongoose';
import {
  Cart,
  InventoryBatch,
  Order,
  OrderStatus,
  Payment,
  PaymentMethod,
  Product,
  StockAdjustment,
  VendorProfile,
} from '../models';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';
import { createNotification, recordAuditLog } from './audit.service';
import { evaluateBatchStatus } from './inventory.service';

const DELIVERY_FREE_THRESHOLD = 500;
const FLAT_DELIVERY_FEE = 40;

const VALID_VENDOR_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['READY_FOR_PICKUP', 'SHIPPED', 'CANCELLED'],
  READY_FOR_PICKUP: ['SHIPPED', 'DELIVERED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUND_SIMULATED: [],
};

function generateOrderNumber(): string {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `FF-${ts}-${rand}`;
}

function generateTransactionRef(): string {
  return `SIM-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

async function runWithOptionalTransaction<T>(
  work: (session: ClientSession | null) => Promise<T>
): Promise<T> {
  let session: ClientSession | null = null;
  try {
    session = await mongoose.startSession();
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    const isStandaloneNoTxn =
      message.includes('Transaction numbers are only allowed on a replica set member') ||
      message.includes('transactions are not supported');
    if (isStandaloneNoTxn) {
      if (session) await session.endSession();
      return work(null);
    }
    throw err;
  } finally {
    if (session) {
      await session.endSession().catch(() => undefined);
    }
  }
}

export async function createOrdersFromCheckout(params: {
  customerId: string;
  items?: Array<{ productId: string; quantity: number }>;
  deliveryAddress: {
    fullName: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  paymentMethod: PaymentMethod;
  idempotencyKey?: string;
  clearCart: boolean;
}) {
  // Check idempotency key first to prevent duplicate order submissions
  if (params.idempotencyKey) {
    const existing = await Order.find({
      customerId: params.customerId,
      idempotencyKey: { $regex: `^${params.idempotencyKey}` },
    }).sort({ createdAt: 1 });
    if (existing.length > 0) {
      return { orders: existing, duplicate: true };
    }
  }

  let requestedItems = params.items;
  if (!requestedItems || requestedItems.length === 0) {
    const cart = await Cart.findOne({ userId: params.customerId });
    if (!cart || cart.items.length === 0) {
      throw new BadRequestError('Your shopping cart is empty');
    }
    requestedItems = cart.items.map((item) => ({
      productId: item.productId.toString(),
      quantity: item.quantity,
    }));
  }

  // Merge duplicate product entries in request
  const qtyByProduct = new Map<string, number>();
  for (const item of requestedItems) {
    if (item.quantity <= 0) throw new BadRequestError('Quantity must be greater than zero');
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
  }

  return runWithOptionalTransaction(async (session) => {
    const productIds = Array.from(qtyByProduct.keys());
    const products = await Product.find({ _id: { $in: productIds } }).session(session);
    if (products.length !== productIds.length) {
      throw new NotFoundError('One or more requested fruits no longer exist');
    }

    // Group items by vendorId so each vendor gets an isolated order
    const itemsByVendor = new Map<string, typeof products>();
    for (const product of products) {
      if (!product.isAvailable) {
        throw new BadRequestError(`${product.name} is currently unavailable`);
      }
      const reqQty = qtyByProduct.get(product._id.toString()) || 0;
      if (product.availableQuantity < reqQty) {
        throw new ConflictError(
          `Insufficient stock for ${product.name}. Requested ${reqQty}, available ${product.availableQuantity}`
        );
      }
      const vKey = product.vendorId.toString();
      const list = itemsByVendor.get(vKey) || [];
      list.push(product);
      itemsByVendor.set(vKey, list);
    }

    const createdOrders = [];
    let vendorIndex = 0;

    for (const [vendorId, vendorProducts] of itemsByVendor.entries()) {
      const vendorProfile = await VendorProfile.findById(vendorId).session(session);
      if (!vendorProfile || vendorProfile.approvalStatus !== 'APPROVED') {
        throw new BadRequestError('Selected vendor is not approved to fulfill orders');
      }

      const orderItems = [];
      let subtotal = 0;

      for (const prod of vendorProducts) {
        const qty = qtyByProduct.get(prod._id.toString())!;

        // Atomic stock deduction guard to prevent race conditions
        const updatedProd = await Product.findOneAndUpdate(
          { _id: prod._id, availableQuantity: { $gte: qty } },
          { $inc: { availableQuantity: -qty, totalSold: qty } },
          { new: true, session: session ?? undefined }
        );

        if (!updatedProd) {
          throw new ConflictError(`Insufficient stock for ${prod.name}`);
        }

        const prevQty = updatedProd.availableQuantity + qty;

        // Deduct from earliest non-expired batches (FEFO)
        const now = new Date();
        const batches = await InventoryBatch.find({
          productId: prod._id,
          remainingQuantity: { $gt: 0 },
          expectedExpiryDate: { $gt: now },
        })
          .sort({ expectedExpiryDate: 1 })
          .session(session);

        let left = qty;
        for (const batch of batches) {
          if (left <= 0) break;
          const take = Math.min(batch.remainingQuantity, left);
          batch.remainingQuantity -= take;
          left -= take;
          batch.status = evaluateBatchStatus(
            batch.remainingQuantity,
            batch.expectedExpiryDate,
            prod.lowStockThreshold || vendorProfile.lowStockThreshold,
            vendorProfile.nearExpiryDaysThreshold
          );
          await batch.save({ session: session ?? undefined });
        }

        const effectiveUnitPrice = Number(
          (prod.pricePerUnit * (1 - (prod.discountPercent || 0) / 100)).toFixed(2)
        );
        const lineTotal = Number((effectiveUnitPrice * qty).toFixed(2));
        subtotal = Number((subtotal + lineTotal).toFixed(2));

        orderItems.push({
          productId: prod._id,
          productName: prod.name,
          unit: prod.unit,
          quantity: qty,
          unitPrice: prod.pricePerUnit,
          discountPercent: prod.discountPercent || 0,
          lineTotal,
          image: prod.images[0],
        });

        await StockAdjustment.create(
          [
            {
              productId: prod._id,
              vendorId: prod.vendorId,
              performedBy: new Types.ObjectId(params.customerId),
              type: 'SALE_DEDUCTION',
              quantityDelta: -qty,
              previousQuantity: prevQty,
              newQuantity: updatedProd.availableQuantity,
              reason: 'Customer order placed',
            },
          ],
          { session: session ?? undefined }
        );
      }

      const deliveryFee = subtotal >= DELIVERY_FREE_THRESHOLD ? 0 : FLAT_DELIVERY_FEE;
      const totalAmount = Number((subtotal + deliveryFee).toFixed(2));
      const scopedIdempotency = params.idempotencyKey
        ? vendorIndex === 0
          ? params.idempotencyKey
          : `${params.idempotencyKey}-${vendorIndex}`
        : undefined;
      vendorIndex += 1;

      const isOnline = params.paymentMethod === 'SIMULATED_ONLINE';
      const [order] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            customerId: new Types.ObjectId(params.customerId),
            vendorId: new Types.ObjectId(vendorId),
            items: orderItems,
            subtotal,
            deliveryFee,
            totalAmount,
            status: 'PENDING',
            statusHistory: [
              {
                status: 'PENDING',
                note: 'Order placed by customer',
                changedBy: new Types.ObjectId(params.customerId),
                changedAt: new Date(),
              },
            ],
            deliveryAddress: params.deliveryAddress,
            paymentMethod: params.paymentMethod,
            paymentStatus: isOnline ? 'PAID_SIMULATED' : 'PENDING',
            idempotencyKey: scopedIdempotency,
          },
        ],
        { session: session ?? undefined }
      );

      await Payment.create(
        [
          {
            orderId: order._id,
            customerId: order.customerId,
            vendorId: order.vendorId,
            amount: totalAmount,
            method: params.paymentMethod,
            status: isOnline ? 'COMPLETED_SIMULATED' : 'PENDING',
            transactionRef: generateTransactionRef(),
            isSimulated: true,
            notes: isOnline
              ? 'Simulated online payment (demo only, no real charge)'
              : 'Cash on delivery selected',
          },
        ],
        { session: session ?? undefined }
      );

      await createNotification({
        userId: vendorProfile.userId,
        title: `New Order ${order.orderNumber}`,
        message: `Received a new order worth Rs.${order.totalAmount} (${order.items.length} item(s)).`,
        type: 'ORDER',
        link: '/vendor/orders',
      });

      createdOrders.push(order);
    }

    if (params.clearCart) {
      await Cart.findOneAndUpdate(
        { userId: params.customerId },
        { $set: { items: [] } },
        { session: session ?? undefined }
      );
    }

    return { orders: createdOrders, duplicate: false };
  });
}

async function restoreOrderStockOnce(
  orderId: Types.ObjectId,
  actorId: string,
  reason: string,
  session: ClientSession | null
): Promise<void> {
  // Atomic claim so stock can never be restored twice
  const claimed = await Order.findOneAndUpdate(
    { _id: orderId, stockRestored: false },
    { $set: { stockRestored: true } },
    { new: true, session: session ?? undefined }
  );
  if (!claimed) return;

  for (const item of claimed.items) {
    const product = await Product.findById(item.productId).session(session);
    if (!product) continue;

    const prevQty = product.availableQuantity;
    product.availableQuantity += item.quantity;
    product.totalSold = Math.max(0, product.totalSold - item.quantity);
    await product.save({ session: session ?? undefined });

    // Restore into latest active/non-expired batch if present
    const batch = await InventoryBatch.findOne({
      productId: product._id,
      expectedExpiryDate: { $gt: new Date() },
    })
      .sort({ expectedExpiryDate: -1 })
      .session(session);

    if (batch) {
      batch.remainingQuantity += item.quantity;
      batch.status = 'ACTIVE';
      await batch.save({ session: session ?? undefined });
    }

    await StockAdjustment.create(
      [
        {
          productId: product._id,
          vendorId: claimed.vendorId,
          batchId: batch?._id,
          performedBy: new Types.ObjectId(actorId),
          type: 'ORDER_RESTORE',
          quantityDelta: item.quantity,
          previousQuantity: prevQty,
          newQuantity: product.availableQuantity,
          reason,
          orderId: claimed._id,
        },
      ],
      { session: session ?? undefined }
    );
  }
}

export async function updateVendorOrderStatus(params: {
  orderId: string;
  vendorProfileId: string;
  actorUserId: string;
  nextStatus: OrderStatus;
  note?: string;
  rejectionReason?: string;
}) {
  return runWithOptionalTransaction(async (session) => {
    const order = await Order.findById(params.orderId).session(session);
    if (!order) throw new NotFoundError('Order not found');
    if (order.vendorId.toString() !== params.vendorProfileId) {
      throw new ForbiddenError('You can only manage orders belonging to your store');
    }

    const allowed = VALID_VENDOR_TRANSITIONS[order.status] || [];
    if (!allowed.includes(params.nextStatus)) {
      throw new BadRequestError(
        `Cannot transition order from ${order.status} to ${params.nextStatus}`
      );
    }

    if (params.nextStatus === 'CANCELLED') {
      if (!params.rejectionReason && !params.note) {
        throw new BadRequestError('Please provide a rejection or cancellation reason');
      }
      order.rejectionReason = params.rejectionReason || params.note;
      await restoreOrderStockOnce(
        order._id as Types.ObjectId,
        params.actorUserId,
        `Vendor rejected/cancelled order ${order.orderNumber}`,
        session
      );

      if (order.paymentMethod === 'SIMULATED_ONLINE' && order.paymentStatus === 'PAID_SIMULATED') {
        order.paymentStatus = 'REFUND_SIMULATED';
        order.status = 'REFUND_SIMULATED';
        await Payment.findOneAndUpdate(
          { orderId: order._id },
          { $set: { status: 'REFUNDED_SIMULATED', notes: 'Simulated refund processed on vendor cancellation' } },
          { session: session ?? undefined }
        );
      } else {
        order.status = 'CANCELLED';
      }
    } else {
      order.status = params.nextStatus;
      if (params.nextStatus === 'DELIVERED' && order.paymentMethod === 'COD') {
        order.paymentStatus = 'PAID_SIMULATED';
        await Payment.findOneAndUpdate(
          { orderId: order._id },
          { $set: { status: 'COMPLETED_SIMULATED', notes: 'Cash on delivery collected' } },
          { session: session ?? undefined }
        );
      }
    }

    order.statusHistory.push({
      status: order.status,
      note: params.note || params.rejectionReason || `Updated to ${order.status}`,
      changedBy: new Types.ObjectId(params.actorUserId),
      changedAt: new Date(),
    });

    await order.save({ session: session ?? undefined });

    await createNotification({
      userId: order.customerId,
      title: `Order ${order.orderNumber} ${order.status.replace(/_/g, ' ')}`,
      message: order.rejectionReason
        ? `Your order was cancelled: ${order.rejectionReason}`
        : `Your order status is now ${order.status.replace(/_/g, ' ')}.`,
      type: 'ORDER',
      link: `/customer/orders`,
    });

    await recordAuditLog({
      actorId: params.actorUserId,
      actorRole: 'VENDOR',
      action: `ORDER_STATUS_${order.status}`,
      targetType: 'Order',
      targetId: order._id.toString(),
      details: { orderNumber: order.orderNumber, nextStatus: order.status },
    });

    return order;
  });
}

export async function cancelCustomerOrder(params: {
  orderId: string;
  actorUserId: string;
  actorRole: string;
  reason: string;
}) {
  return runWithOptionalTransaction(async (session) => {
    const order = await Order.findById(params.orderId).session(session);
    if (!order) throw new NotFoundError('Order not found');

    if (params.actorRole !== 'ADMIN' && order.customerId.toString() !== params.actorUserId) {
      throw new ForbiddenError('You can only cancel your own orders');
    }

    if (order.status === 'CANCELLED' || order.status === 'REFUND_SIMULATED') {
      throw new ConflictError('Order is already cancelled');
    }

    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestError(
        `Orders in ${order.status} status can no longer be cancelled by customer`
      );
    }

    order.cancellationReason = params.reason;
    await restoreOrderStockOnce(
      order._id as Types.ObjectId,
      params.actorUserId,
      `Customer cancelled order ${order.orderNumber}: ${params.reason}`,
      session
    );

    if (order.paymentMethod === 'SIMULATED_ONLINE' && order.paymentStatus === 'PAID_SIMULATED') {
      order.paymentStatus = 'REFUND_SIMULATED';
      order.status = 'REFUND_SIMULATED';
      await Payment.findOneAndUpdate(
        { orderId: order._id },
        { $set: { status: 'REFUNDED_SIMULATED', notes: 'Simulated refund on customer cancellation' } },
        { session: session ?? undefined }
      );
    } else {
      order.status = 'CANCELLED';
    }

    order.statusHistory.push({
      status: order.status,
      note: `Cancelled: ${params.reason}`,
      changedBy: new Types.ObjectId(params.actorUserId),
      changedAt: new Date(),
    });

    await order.save({ session: session ?? undefined });

    const vendor = await VendorProfile.findById(order.vendorId).lean();
    if (vendor) {
      await createNotification({
        userId: vendor.userId,
        title: `Order ${order.orderNumber} Cancelled`,
        message: `Customer cancelled order: ${params.reason}`,
        type: 'ORDER',
        link: '/vendor/orders',
      });
    }

    return order;
  });
}
