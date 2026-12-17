import mongoose, { Document, Schema, Types } from 'mongoose';

export type BatchStatus = 'ACTIVE' | 'LOW_STOCK' | 'NEAR_EXPIRY' | 'EXPIRED' | 'DEPLETED';

export interface IInventoryBatch extends Document {
  productId: Types.ObjectId;
  vendorId: Types.ObjectId;
  batchNumber: string;
  quantityReceived: number;
  remainingQuantity: number;
  procurementDate: Date;
  expectedExpiryDate: Date;
  costPrice: number;
  sellingPrice: number;
  status: BatchStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InventoryBatchSchema = new Schema<IInventoryBatch>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'VendorProfile',
      required: true,
    },
    batchNumber: {
      type: String,
      required: [true, 'Batch number is required'],
      trim: true,
      maxlength: 60,
    },
    quantityReceived: {
      type: Number,
      required: true,
      min: [1, 'Quantity received must be at least 1'],
    },
    remainingQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    procurementDate: {
      type: Date,
      required: true,
    },
    expectedExpiryDate: {
      type: Date,
      required: true,
    },
    costPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'LOW_STOCK', 'NEAR_EXPIRY', 'EXPIRED', 'DEPLETED'],
      default: 'ACTIVE',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  { timestamps: true }
);

InventoryBatchSchema.index({ vendorId: 1, expectedExpiryDate: 1 });
InventoryBatchSchema.index({ productId: 1, remainingQuantity: 1 });
InventoryBatchSchema.index({ vendorId: 1, batchNumber: 1 }, { unique: true });

export const InventoryBatch = mongoose.model<IInventoryBatch>(
  'InventoryBatch',
  InventoryBatchSchema
);
