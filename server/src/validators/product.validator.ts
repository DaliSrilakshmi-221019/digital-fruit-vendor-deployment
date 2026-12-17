import { z } from 'zod';

const categories = [
  'Tropical',
  'Citrus',
  'Berries',
  'Orchard',
  'Melons',
  'Exotic',
  'Seasonal',
] as const;

const units = ['kg', 'dozen', 'piece', 'box', '500g'] as const;

export const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  category: z.enum(categories),
  unit: z.enum(units).default('kg'),
  pricePerUnit: z.coerce.number().positive('Price must be greater than 0'),
  discountPercent: z.coerce.number().min(0).max(80).default(0),
  availableQuantity: z.coerce.number().int().min(0, 'Stock quantity cannot be negative'),
  lowStockThreshold: z.coerce.number().int().min(1).max(500).default(10),
  isAvailable: z.boolean().default(true),
  isSeasonal: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  origin: z.string().trim().max(100).optional(),
  images: z.array(z.string().trim().min(1)).max(5).default([]),
});

export const updateProductSchema = createProductSchema.partial();

export const createBatchSchema = z.object({
  productId: z.string().trim().min(1, 'Product ID is required'),
  batchNumber: z.string().trim().min(2, 'Batch number is required').max(60),
  quantityReceived: z.coerce.number().int().min(1, 'Quantity received must be at least 1'),
  remainingQuantity: z.coerce.number().int().min(0).optional(),
  procurementDate: z.string().min(1, 'Procurement date is required'),
  expectedExpiryDate: z.string().min(1, 'Expected expiry date is required'),
  costPrice: z.coerce.number().min(0, 'Cost price cannot be negative'),
  sellingPrice: z.coerce.number().min(0, 'Selling price cannot be negative'),
  notes: z.string().trim().max(300).optional(),
});

export const updateBatchSchema = z.object({
  remainingQuantity: z.coerce.number().int().min(0).optional(),
  expectedExpiryDate: z.string().optional(),
  costPrice: z.coerce.number().min(0).optional(),
  sellingPrice: z.coerce.number().min(0).optional(),
  notes: z.string().trim().max(300).optional(),
});

export const recordWastageSchema = z.object({
  productId: z.string().trim().min(1),
  batchId: z.string().trim().optional(),
  quantity: z.coerce.number().int().min(1, 'Wastage quantity must be at least 1'),
  reason: z.string().trim().min(3, 'Please specify wastage reason').max(300),
  type: z.enum(['WASTAGE', 'EXPIRED_WRITE_OFF']).default('WASTAGE'),
});
