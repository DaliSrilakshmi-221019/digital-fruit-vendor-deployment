import mongoose, { Document, Schema, Types } from 'mongoose';

export type FruitCategory =
  | 'Tropical'
  | 'Citrus'
  | 'Berries'
  | 'Orchard'
  | 'Melons'
  | 'Exotic'
  | 'Seasonal';

export type ProductUnit = 'kg' | 'dozen' | 'piece' | 'box' | '500g';

export interface IProduct extends Document {
  vendorId: Types.ObjectId;
  ownerUserId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  category: FruitCategory;
  unit: ProductUnit;
  pricePerUnit: number;
  discountPercent: number;
  availableQuantity: number;
  lowStockThreshold: number;
  isAvailable: boolean;
  isSeasonal: boolean;
  isFeatured: boolean;
  origin?: string;
  images: string[];
  rating: number;
  totalSold: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'VendorProfile',
      required: true,
    },
    ownerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ['Tropical', 'Citrus', 'Berries', 'Orchard', 'Melons', 'Exotic', 'Seasonal'],
      required: true,
    },
    unit: {
      type: String,
      enum: ['kg', 'dozen', 'piece', 'box', '500g'],
      default: 'kg',
      required: true,
    },
    pricePerUnit: {
      type: Number,
      required: true,
      min: [1, 'Price must be positive'],
    },
    discountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 80,
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 10,
      min: 1,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isSeasonal: {
      type: Boolean,
      default: false,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    origin: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    images: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 4.7,
      min: 0,
      max: 5,
    },
    totalSold: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

ProductSchema.index({ category: 1, isAvailable: 1 });
ProductSchema.index({ vendorId: 1, isAvailable: 1 });
ProductSchema.index({ slug: 1, vendorId: 1 }, { unique: true });
ProductSchema.index({ pricePerUnit: 1 });
ProductSchema.index({ name: 'text', description: 'text', category: 'text' });

export const Product = mongoose.model<IProduct>('Product', ProductSchema);
