import { z } from 'zod';

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    email: z.string().trim().email('Valid email address is required').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100)
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    phone: z.string().trim().min(7).max(20).optional(),
    role: z.enum(['CUSTOMER', 'VENDOR']).default('CUSTOMER'),
    businessName: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    businessAddress: z.string().trim().min(5).max(250).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    state: z.string().trim().min(2).max(80).optional(),
    pincode: z.string().trim().min(4).max(15).optional(),
    gstOrLicenseNumber: z.string().trim().max(50).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === 'VENDOR') {
      if (!data.businessName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['businessName'],
          message: 'Business name is required for vendor registration',
        });
      }
      if (!data.businessAddress) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['businessAddress'],
          message: 'Business address is required for vendor registration',
        });
      }
      if (!data.city) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['city'],
          message: 'City is required for vendor registration',
        });
      }
      if (!data.state) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['state'],
          message: 'State is required for vendor registration',
        });
      }
      if (!data.pincode) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pincode'],
          message: 'Pincode is required for vendor registration',
        });
      }
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
  businessName: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  businessAddress: z.string().trim().min(5).max(250).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(80).optional(),
  pincode: z.string().trim().min(4).max(15).optional(),
  lowStockThreshold: z.number().int().min(1).max(500).optional(),
  nearExpiryDaysThreshold: z.number().int().min(1).max(30).optional(),
});
