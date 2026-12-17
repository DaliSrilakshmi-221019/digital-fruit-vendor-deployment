import { z } from 'zod';

export const cartItemSchema = z.object({
  productId: z.string().trim().min(1, 'Product ID is required'),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(500),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0, 'Quantity cannot be negative').max(500),
});

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.coerce.number().int().min(1).max(500),
      })
    )
    .optional(),
  deliveryAddress: z.object({
    fullName: z.string().trim().min(2).max(100),
    phone: z.string().trim().min(7).max(20),
    street: z.string().trim().min(4).max(200),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    pincode: z.string().trim().min(4).max(15),
  }),
  paymentMethod: z.enum(['COD', 'SIMULATED_ONLINE']),
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
  clearCart: z.boolean().default(true),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'CONFIRMED',
    'PROCESSING',
    'READY_FOR_PICKUP',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
  ]),
  note: z.string().trim().max(300).optional(),
  rejectionReason: z.string().trim().max(300).optional(),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, 'Please provide a cancellation reason').max(300),
});

export const vendorApprovalSchema = z.object({
  approvalStatus: z.enum(['APPROVED', 'REJECTED']),
  rejectionReason: z.string().trim().max(500).optional(),
});

export const userStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  street: z.string().trim().min(4).max(200),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  pincode: z.string().trim().min(4).max(15),
  isDefault: z.boolean().default(false),
});

export const complaintSchema = z.object({
  orderId: z.string().trim().optional(),
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(10).max(1000),
});

export const resolveComplaintSchema = z.object({
  status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED']),
  adminNotes: z.string().trim().max(500).optional(),
});
