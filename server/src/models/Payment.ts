import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IPayment extends Document {
  orderId: Types.ObjectId;
  customerId: Types.ObjectId;
  vendorId: Types.ObjectId;
  amount: number;
  method: 'COD' | 'SIMULATED_ONLINE';
  status: 'PENDING' | 'COMPLETED_SIMULATED' | 'FAILED' | 'REFUNDED_SIMULATED';
  transactionRef: string;
  isSimulated: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentSchema = new Schema<IPayment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'VendorProfile', required: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, enum: ['COD', 'SIMULATED_ONLINE'], required: true },
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED_SIMULATED', 'FAILED', 'REFUNDED_SIMULATED'],
      default: 'PENDING',
    },
    transactionRef: { type: String, required: true, unique: true },
    isSimulated: { type: Boolean, default: true },
    notes: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

PaymentSchema.index({ orderId: 1 });
PaymentSchema.index({ customerId: 1, createdAt: -1 });

export const Payment = mongoose.model<IPayment>('Payment', PaymentSchema);
