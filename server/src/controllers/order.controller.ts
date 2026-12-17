import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Order } from '../models';
import * as orderService from '../services/order.service';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export async function createOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
  const result = await orderService.createOrdersFromCheckout({
    customerId: req.user!.id,
    items: req.body.items,
    deliveryAddress: req.body.deliveryAddress,
    paymentMethod: req.body.paymentMethod,
    idempotencyKey: req.body.idempotencyKey,
    clearCart: req.body.clearCart ?? true,
  });

  res.status(result.duplicate ? 200 : 201).json({
    success: true,
    message: result.duplicate
      ? 'Duplicate request detected; returning existing order'
      : 'Order placed successfully',
    data: result.orders,
  });
}

export async function listOrders(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { status, page = '1', limit = '20' } = req.query as Record<string, string | undefined>;
  const filter: Record<string, unknown> = {};

  if (req.user!.role === 'CUSTOMER') {
    filter.customerId = req.user!.id;
  } else if (req.user!.role === 'VENDOR') {
    filter.vendorId = req.user!.vendorProfileId;
  }

  if (status && status !== 'ALL') {
    filter.status = status;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate('customerId', 'name email phone')
      .populate('vendorId', 'businessName city state')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
}

export async function getOrderById(req: AuthenticatedRequest, res: Response): Promise<void> {
  const order = await Order.findById(req.params.id)
    .populate('customerId', 'name email phone')
    .populate('vendorId', 'businessName city state ownerName')
    .lean();

  if (!order) throw new NotFoundError('Order not found');

  const isOwnerCustomer = order.customerId?._id?.toString() === req.user!.id;
  const isOwnerVendor = order.vendorId?._id?.toString() === req.user!.vendorProfileId;
  if (req.user!.role !== 'ADMIN' && !isOwnerCustomer && !isOwnerVendor) {
    throw new ForbiddenError('Not authorized to view this order');
  }

  res.status(200).json({ success: true, data: order });
}

export async function updateOrderStatusHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const updated = await orderService.updateVendorOrderStatus({
    orderId: req.params.id,
    vendorProfileId: req.user!.vendorProfileId!,
    actorUserId: req.user!.id,
    nextStatus: req.body.status,
    note: req.body.note,
    rejectionReason: req.body.rejectionReason,
  });

  res.status(200).json({
    success: true,
    message: `Order status updated to ${updated.status}`,
    data: updated,
  });
}

export async function cancelOrderHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  const cancelled = await orderService.cancelCustomerOrder({
    orderId: req.params.id,
    actorUserId: req.user!.id,
    actorRole: req.user!.role,
    reason: req.body.reason,
  });

  res.status(200).json({
    success: true,
    message: 'Order cancelled and stock restored',
    data: cancelled,
  });
}
