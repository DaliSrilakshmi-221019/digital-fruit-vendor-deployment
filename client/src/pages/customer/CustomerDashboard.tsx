import React, { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import {
  Heart,
  LayoutDashboard,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ProductCard } from '../../components/ProductCard';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Address, Order, Product } from '../../types';

const customerNav: SidebarNavItem[] = [
  { to: '/customer', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/customer/orders', label: 'My Orders', icon: <Package className="h-4 w-4" /> },
  { to: '/customer/wishlist', label: 'Wishlist', icon: <Heart className="h-4 w-4" /> },
  { to: '/customer/profile', label: 'Profile & Addresses', icon: <UserIcon className="h-4 w-4" /> },
];

const CustomerOverview: React.FC<{ orders: Order[]; wishlistCount: number }> = ({
  orders,
  wishlistCount,
}) => {
  const { user } = useAuth();
  const { cart } = useCart();

  const activeOrders = orders.filter(
    (o) => !['DELIVERED', 'CANCELLED', 'REFUND_SIMULATED'].includes(o.status)
  ).length;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E4E7DF] bg-white p-6 shadow-sm">
        <h2 className="font-display text-2xl font-bold text-[#202824]">
          Welcome back, {user?.name}
        </h2>
        <p className="mt-1 text-sm text-[#526058]">
          Track your active orchard deliveries, manage saved addresses, and reorder favorite fruits.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#066448]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Browse Fresh Fruits</span>
          </Link>
          <Link
            to="/cart"
            className="rounded-xl border border-[#D8DDD3] px-5 py-2.5 text-sm font-semibold text-[#202824] hover:bg-[#FAFAF5]"
          >
            View Cart ({cart.itemCount})
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#526058]">
            Total Orders
          </p>
          <p className="tabular-nums mt-2 font-display text-3xl font-extrabold text-[#202824]">
            {orders.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#526058]">
            Active Deliveries
          </p>
          <p className="tabular-nums mt-2 font-display text-3xl font-extrabold text-[#087F5B]">
            {activeOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#526058]">
            Wishlist Items
          </p>
          <p className="tabular-nums mt-2 font-display text-3xl font-extrabold text-[#202824]">
            {wishlistCount}
          </p>
        </div>
      </div>
    </div>
  );
};

const CustomerOrdersView: React.FC<{
  orders: Order[];
  onRefresh: () => Promise<void>;
}> = ({ orders, onRefresh }) => {
  const { showToast } = useToast();
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('Changed delivery plans');
  const [submitting, setSubmitting] = useState(false);

  const [complaintOrder, setComplaintOrder] = useState<Order | null>(null);
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintMessage, setComplaintMessage] = useState('');

  const handleCancelOrder = async () => {
    if (!cancelTarget) return;
    setSubmitting(true);
    try {
      await api.post(`/orders/${cancelTarget._id}/cancel`, { reason: cancelReason });
      showToast(`Order ${cancelTarget.orderNumber} cancelled`);
      setCancelTarget(null);
      await onRefresh();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not cancel order'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const submitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintOrder) return;
    try {
      await api.post('/users/complaints', {
        orderId: complaintOrder._id,
        subject: complaintSubject,
        message: complaintMessage,
      });
      showToast('Support ticket submitted to FreshFlow administrators');
      setComplaintOrder(null);
      setComplaintSubject('');
      setComplaintMessage('');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not submit complaint'), 'error');
    }
  };

  if (orders.length === 0) {
    return (
      <EmptyState
        title="No orders yet"
        description="Once you place an order in the marketplace, track every status milestone here."
        action={
          <Link
            to="/shop"
            className="rounded-xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Shop Fruits
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);
        const vendorName =
          typeof order.vendorId === 'object' ? order.vendorId.businessName : 'FreshFlow Vendor';
        return (
          <div
            key={order._id}
            className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7DF] pb-3">
              <div>
                <p className="font-display text-lg font-bold text-[#202824]">
                  {order.orderNumber}
                </p>
                <p className="text-xs text-[#526058]">
                  {vendorName} • {new Date(order.createdAt).toLocaleString()} • Payment:{' '}
                  {order.paymentMethod.replace('_', ' ')} ({order.paymentStatus.replace('_', ' ')})
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={order.status} />
                <span className="tabular-nums font-display text-lg font-bold text-[#087F5B]">
                  ₹{order.totalAmount}
                </span>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span className="text-[#202824]">
                    {item.productName} × {item.quantity} {item.unit}
                  </span>
                  <span className="tabular-nums font-semibold">₹{item.lineTotal}</span>
                </div>
              ))}
            </div>

            {/* Order Status Timeline */}
            <div className="mt-4 rounded-xl bg-[#FAFAF5] p-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#526058]">
                Order Tracking Timeline
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {order.statusHistory.map((h, i) => (
                  <span
                    key={i}
                    className="rounded-lg border border-[#E4E7DF] bg-white px-2.5 py-1 text-xs text-[#202824]"
                  >
                    <strong>{h.status.replace(/_/g, ' ')}</strong> •{' '}
                    {new Date(h.changedAt).toLocaleDateString()}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setComplaintOrder(order)}
                className="rounded-xl border border-[#D8DDD3] px-3.5 py-1.5 text-xs font-semibold text-[#202824] hover:bg-[#FAFAF5]"
              >
                Report Issue
              </button>
              {canCancel && (
                <button
                  type="button"
                  onClick={() => setCancelTarget(order)}
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  Cancel Order
                </button>
              )}
            </div>
          </div>
        );
      })}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel ${cancelTarget?.orderNumber}?`}
        description="Cancelling this order will restore reserved stock to the vendor and initiate a simulated refund if paid online."
        confirmLabel="Cancel Order"
        loading={submitting}
        onConfirm={() => void handleCancelOrder()}
        onCancel={() => setCancelTarget(null)}
      >
        <label className="text-xs font-semibold text-[#202824]">Cancellation Reason</label>
        <input
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
        />
      </ConfirmDialog>

      {complaintOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={submitComplaint}
            className="w-full max-w-md rounded-2xl border border-[#E4E7DF] bg-white p-6 shadow-xl"
          >
            <h3 className="font-display text-lg font-bold text-[#202824]">
              Support / Complaint for {complaintOrder.orderNumber}
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold">Subject</label>
                <input
                  required
                  minLength={3}
                  value={complaintSubject}
                  onChange={(e) => setComplaintSubject(e.target.value)}
                  placeholder="e.g., Damaged crate or late delivery"
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Details</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={complaintMessage}
                  onChange={(e) => setComplaintMessage(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setComplaintOrder(null)}
                className="rounded-xl border border-[#D8DDD3] px-4 py-2 text-sm font-semibold"
              >
                Close
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white"
              >
                Submit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const CustomerProfileView: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    pincode: '',
  });

  const loadAddresses = useCallback(async () => {
    const res = await api.get<{ success: boolean; data: { addresses: Address[] } }>('/users/profile');
    setAddresses(res.data.data.addresses || []);
  }, []);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/users/profile', { name, phone });
      await refreshUser();
      showToast('Profile updated');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update profile'), 'error');
    }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users/addresses', { ...newAddr, isDefault: addresses.length === 0 });
      setNewAddr({
        label: 'Home',
        fullName: user?.name || '',
        phone: user?.phone || '',
        street: '',
        city: '',
        state: '',
        pincode: '',
      });
      await loadAddresses();
      showToast('Address added');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save address'), 'error');
    }
  };

  const removeAddress = async (id: string) => {
    await api.delete(`/users/addresses/${id}`);
    await loadAddresses();
    showToast('Address deleted', 'info');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={saveProfile} className="rounded-2xl border border-[#E4E7DF] bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#202824]">Personal Details</h2>
        <div className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-semibold">Full Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Email</label>
            <input
              disabled
              value={user?.email || ''}
              className="mt-1 w-full rounded-xl border border-[#E4E7DF] bg-gray-100 px-3.5 py-2 text-sm text-gray-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#066448]"
          >
            Save Profile
          </button>
        </div>
      </form>

      <div className="space-y-4">
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#202824]">
            <MapPin className="h-5 w-5 text-[#087F5B]" />
            <span>Saved Delivery Addresses</span>
          </h2>
          <div className="mt-3 space-y-2">
            {addresses.map((addr) => (
              <div
                key={addr._id}
                className="flex items-start justify-between rounded-xl border border-[#E4E7DF] bg-[#FAFAF5] p-3 text-xs"
              >
                <div>
                  <span className="font-bold text-[#087F5B]">{addr.label}</span>
                  <p className="font-semibold text-[#202824]">{addr.fullName}</p>
                  <p className="text-[#526058]">
                    {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void removeAddress(addr._id)}
                  aria-label="Delete address"
                  className="text-gray-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={addAddress} className="rounded-2xl border border-[#E4E7DF] bg-white p-6">
          <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-[#202824]">
            <Plus className="h-4 w-4 text-[#087F5B]" />
            <span>Add New Address</span>
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Label (Home/Work)"
              value={newAddr.label}
              onChange={(e) => setNewAddr((p) => ({ ...p, label: e.target.value }))}
              className="rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Phone"
              value={newAddr.phone}
              onChange={(e) => setNewAddr((p) => ({ ...p, phone: e.target.value }))}
              className="rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Street address"
              value={newAddr.street}
              onChange={(e) => setNewAddr((p) => ({ ...p, street: e.target.value }))}
              className="rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm sm:col-span-2"
            />
            <input
              required
              placeholder="City"
              value={newAddr.city}
              onChange={(e) => setNewAddr((p) => ({ ...p, city: e.target.value }))}
              className="rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="State"
              value={newAddr.state}
              onChange={(e) => setNewAddr((p) => ({ ...p, state: e.target.value }))}
              className="rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Pincode"
              value={newAddr.pincode}
              onChange={(e) => setNewAddr((p) => ({ ...p, pincode: e.target.value }))}
              className="rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="mt-3 rounded-xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white"
          >
            Save Address
          </button>
        </form>
      </div>
    </div>
  );
};

export const CustomerDashboard: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const { showToast } = useToast();

  const loadData = useCallback(async () => {
    try {
      const [ordRes, wishRes] = await Promise.all([
        api.get<{ success: boolean; data: { items: Order[] } }>('/orders'),
        api.get<{ success: boolean; data: Product[] }>('/users/wishlist'),
      ]);
      setOrders(ordRes.data.data.items);
      setWishlist(wishRes.data.data);
    } catch {
      // handled silently on mount
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleWishlist = async (productId: string) => {
    await api.post(`/users/wishlist/${productId}`);
    setWishlist((prev) => prev.filter((p) => p._id !== productId));
    showToast('Removed from wishlist', 'info');
  };

  return (
    <DashboardLayout title="Customer Portal" navItems={customerNav}>
      <Routes>
        <Route
          index
          element={<CustomerOverview orders={orders} wishlistCount={wishlist.length} />}
        />
        <Route
          path="orders"
          element={<CustomerOrdersView orders={orders} onRefresh={loadData} />}
        />
        <Route
          path="wishlist"
          element={
            wishlist.length === 0 ? (
              <EmptyState
                title="Your wishlist is empty"
                description="Save fruits you love from the marketplace for fast reordering."
                action={
                  <Link
                    to="/shop"
                    className="rounded-xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Explore Marketplace
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {wishlist.map((prod) => (
                  <ProductCard
                    key={prod._id}
                    product={prod}
                    isWishlisted
                    onToggleWishlist={handleToggleWishlist}
                  />
                ))}
              </div>
            )
          }
        />
        <Route path="profile" element={<CustomerProfileView />} />
      </Routes>
    </DashboardLayout>
  );
};
