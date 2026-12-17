import mongoose, { Document, Schema, Types } from 'mongoose';

export type StockAdjustmentType =
  | 'RESTOCK'
  | 'SALE_DEDUCTION'
  | 'ORDER_RESTORE'
  | 'WASTAGE'
  | 'MANUAL_CORRECTION'
  | 'EXPIRED_WRITE_OFF';

export interface IStockAdjustment extends Document {
  productId: Types.ObjectId;
  vendorId: Types.ObjectId;
  batchId?: Types.ObjectId;
  performedBy: Types.ObjectId;
  type: StockAdjustmentType;
  quantityDelta: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  orderId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const StockAdjustmentSchema = new Schema<IStockAdjustment>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'VendorProfile', required: true },
    batchId: { type: Schema.Types.ObjectId, ref: 'InventoryBatch' },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: [
        'RESTOCK',
        'SALE_DEDUCTION',
        'ORDER_RESTORE',
        'WASTAGE',
        'MANUAL_CORRECTION',
        'EXPIRED_WRITE_OFF',
      ],
      required: true,
    },
    quantityDelta: { type: Number, required: true },
    previousQuantity: { type: Number, required: true, min: 0 },
    newQuantity: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true, trim: true, maxlength: 300 },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
  },
  { timestamps: true }
);

StockAdjustmentSchema.index({ vendorId: 1, createdAt: -1 });
StockAdjustmentSchema.index({ productId: 1, createdAt: -1 });

export const StockAdjustment = mongoose.model<IStockAdjustment>(
  'StockAdjustment',
  StockAdjustmentSchema
);
