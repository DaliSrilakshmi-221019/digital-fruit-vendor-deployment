export type UserRole = 'CUSTOMER' | 'VENDOR' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';
export type VendorApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface VendorProfile {
  _id: string;
  userId: string | User;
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
  lowStockThreshold: number;
  nearExpiryDaysThreshold: number;
  rating: number;
  createdAt?: string;
}

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  status: UserStatus;
  avatarUrl?: string;
  createdAt?: string;
  vendorProfile?: VendorProfile | null;
}

export type FruitCategory =
  | 'Tropical'
  | 'Citrus'
  | 'Berries'
  | 'Orchard'
  | 'Melons'
  | 'Exotic'
  | 'Seasonal';

export type ProductUnit = 'kg' | 'dozen' | 'piece' | 'box' | '500g';

export interface Product {
  _id: string;
  vendorId: string | { _id: string; businessName: string; city: string; state?: string; rating?: number; ownerName?: string; description?: string };
  ownerUserId: string;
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
  createdAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  unit: ProductUnit;
  pricePerUnit: number;
  discountPercent: number;
  effectivePrice: number;
  quantity: number;
  lineTotal: number;
  availableQuantity: number;
  isAvailable: boolean;
  image: string;
  vendor?: { _id: string; businessName: string; city: string };
}

export interface CartState {
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  freeDeliveryRemaining: number;
  itemCount: number;
}

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY_FOR_PICKUP'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUND_SIMULATED';

export interface OrderItem {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  lineTotal: number;
  image?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customerId: string | { _id: string; name: string; email: string; phone?: string };
  vendorId: string | { _id: string; businessName: string; city?: string };
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  statusHistory: Array<{ status: OrderStatus; note?: string; changedAt: string }>;
  deliveryAddress: {
    fullName: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  paymentMethod: 'COD' | 'SIMULATED_ONLINE';
  paymentStatus: 'PENDING' | 'PAID_SIMULATED' | 'REFUND_SIMULATED';
  rejectionReason?: string;
  cancellationReason?: string;
  createdAt: string;
}

export interface InventoryBatch {
  _id: string;
  productId: string | { _id: string; name: string; unit: string; category: string; pricePerUnit: number; discountPercent: number };
  batchNumber: string;
  quantityReceived: number;
  remainingQuantity: number;
  procurementDate: string;
  expectedExpiryDate: string;
  costPrice: number;
  sellingPrice: number;
  status: 'ACTIVE' | 'LOW_STOCK' | 'NEAR_EXPIRY' | 'EXPIRED' | 'DEPLETED';
  notes?: string;
}

export interface ExpiryRecommendation {
  batchId: string;
  batchNumber: string;
  productId: string;
  productName: string;
  unit: string;
  remainingQuantity: number;
  expectedExpiryDate: string;
  daysRemaining: number;
  riskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  recommendedDiscountPercent: number;
  recommendedAction: string;
  currentPrice: number;
  suggestedPromoPrice: number;
  estimatedAtRiskValue: number;
}

export interface StockAdjustment {
  _id: string;
  productId: { _id: string; name: string; unit: string } | string;
  type: string;
  quantityDelta: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  createdAt: string;
}

export interface AppNotification {
  _id: string;
  title: string;
  message: string;
  type: 'ORDER' | 'INVENTORY' | 'APPROVAL' | 'SYSTEM';
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export interface Address {
  _id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}
