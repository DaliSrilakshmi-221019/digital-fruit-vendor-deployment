import mongoose, { Document, Schema, Types } from 'mongoose';
import { IOrderItem, OrderItemSchema } from './OrderItem';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY_FOR_PICKUP'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUND_SIMULATED';

export type PaymentMethod = 'COD' | 'SIMULATED_ONLINE';
export type OrderPaymentStatus = 'PENDING' | 'PAID_SIMULATED' | 'REFUND_SIMULATED';

export interface IOrderStatusHistory {
  status: OrderStatus;
  note?: string;
  changedBy: Types.ObjectId;
  changedAt: Date;
}

export interface IDeliveryAddressSnapshot {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
}

export interface IOrder extends Document {
  orderNumber: string;
  customerId: Types.ObjectId;
  vendorId: Types.ObjectId;
  items: IOrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  statusHistory: IOrderStatusHistory[];
  deliveryAddress: IDeliveryAddressSnapshot;
  paymentMethod: PaymentMethod;
  paymentStatus: OrderPaymentStatus;
  idempotencyKey?: string;
  rejectionReason?: string;
  cancellationReason?: string;
  stockRestored: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OrderStatusHistorySchema = new Schema<IOrderStatusHistory>(
  {
    status: {
      type: String,
      enum: [
        'PENDING',
        'CONFIRMED',
        'PROCESSING',
        'READY_FOR_PICKUP',
        'SHIPPED',
        'DELIVERED',
        'CANCELLED',
        'REFUND_SIMULATED',
      ],
      required: true,
    },
    note: { type: String, trim: true, maxlength: 300 },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const DeliveryAddressSnapshotSchema = new Schema<IDeliveryAddressSnapshot>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, trim: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'VendorProfile', required: true },
    items: {
      type: [OrderItemSchema],
      required: true,
      validate: [(val: IOrderItem[]) => val.length > 0, 'Order must contain at least one item'],
    },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: [
        'PENDING',
        'CONFIRMED',
        'PROCESSING',
        'READY_FOR_PICKUP',
        'SHIPPED',
        'DELIVERED',
        'CANCELLED',
        'REFUND_SIMULATED',
      ],
      default: 'PENDING',
      required: true,
    },
    statusHistory: {
      type: [OrderStatusHistorySchema],
      default: [],
    },
    deliveryAddress: {
      type: DeliveryAddressSnapshotSchema,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ['COD', 'SIMULATED_ONLINE'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID_SIMULATED', 'REFUND_SIMULATED'],
      default: 'PENDING',
    },
    idempotencyKey: { type: String, trim: true },
    rejectionReason: { type: String, trim: true, maxlength: 300 },
    cancellationReason: { type: String, trim: true, maxlength: 300 },
    stockRestored: { type: Boolean, default: false },
  },
  { timestamps: true }
);

OrderSchema.index({ customerId: 1, createdAt: -1 });
OrderSchema.index({ vendorId: 1, status: 1, createdAt: -1 });
OrderSchema.index(
  { customerId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

export const Order = mongoose.model<IOrder>('Order', OrderSchema);
