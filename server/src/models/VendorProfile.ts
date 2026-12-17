import mongoose, { Document, Schema, Types } from 'mongoose';

export type VendorApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IPromoDiscountRule {
  daysRemainingLte: number;
  discountPercent: number;
}

export interface IVendorProfile extends Document {
  userId: Types.ObjectId;
  businessName: string;
  ownerName: string;
  description?: string;
  businessAddress: string;
  city: string;
  state: string;
  pincode: string;
  gstOrLicenseNumber?: string;
  approvalStatus: VendorApprovalStatus;
  rejectionReason?: string;
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  lowStockThreshold: number;
  nearExpiryDaysThreshold: number;
  promoDiscountRules: IPromoDiscountRule[];
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

const PromoDiscountRuleSchema = new Schema<IPromoDiscountRule>(
  {
    daysRemainingLte: { type: Number, required: true, min: 0, max: 30 },
    discountPercent: { type: Number, required: true, min: 1, max: 80 },
  },
  { _id: false }
);

const VendorProfileSchema = new Schema<IVendorProfile>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    ownerName: {
      type: String,
      required: [true, 'Owner name is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    businessAddress: {
      type: String,
      required: [true, 'Business address is required'],
      trim: true,
      maxlength: 250,
    },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    state: { type: String, required: true, trim: true, maxlength: 80 },
    pincode: { type: String, required: true, trim: true, maxlength: 15 },
    gstOrLicenseNumber: { type: String, trim: true, maxlength: 50 },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      required: true,
    },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
    lowStockThreshold: { type: Number, default: 10, min: 1, max: 500 },
    nearExpiryDaysThreshold: { type: Number, default: 3, min: 1, max: 30 },
    promoDiscountRules: {
      type: [PromoDiscountRuleSchema],
      default: [
        { daysRemainingLte: 1, discountPercent: 30 },
        { daysRemainingLte: 2, discountPercent: 20 },
        { daysRemainingLte: 3, discountPercent: 10 },
      ],
    },
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
  },
  { timestamps: true }
);

VendorProfileSchema.index({ approvalStatus: 1, createdAt: -1 });

export const VendorProfile = mongoose.model<IVendorProfile>('VendorProfile', VendorProfileSchema);
