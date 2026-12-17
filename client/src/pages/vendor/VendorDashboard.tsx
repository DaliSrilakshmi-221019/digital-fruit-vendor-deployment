import React, { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  AlertCircle,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Package,
  Settings,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { VendorInventorySection } from './VendorInventorySection';
import { VendorOrdersSection } from './VendorOrdersSection';
import { VendorOverviewSection } from './VendorOverviewSection';
import { VendorProductsSection } from './VendorProductsSection';

const vendorNav: SidebarNavItem[] = [
  { to: '/vendor', label: 'Analytics & Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/vendor/products', label: 'Products', icon: <Package className="h-4 w-4" /> },
  { to: '/vendor/inventory', label: 'Smart Inventory', icon: <Boxes className="h-4 w-4" /> },
  { to: '/vendor/orders', label: 'Orders', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/vendor/settings', label: 'Store & Rules', icon: <Settings className="h-4 w-4" /> },
];

const VendorSettingsView: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const vp = user?.vendorProfile;

  const [businessName, setBusinessName] = useState(vp?.businessName || '');
  const [description, setDescription] = useState(vp?.description || '');
  const [lowStockThreshold, setLowStockThreshold] = useState(vp?.lowStockThreshold ?? 10);
  const [nearExpiryDaysThreshold, setNearExpiryDaysThreshold] = useState(
    vp?.nearExpiryDaysThreshold ?? 3
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/users/profile', {
        businessName,
        description,
        lowStockThreshold: Number(lowStockThreshold),
        nearExpiryDaysThreshold: Number(nearExpiryDaysThreshold),
      });
      await refreshUser();
      showToast('Vendor store & alert thresholds updated');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update settings'), 'error');
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-xl rounded-2xl border border-[#E4E7DF] bg-white p-6 shadow-sm">
      <h2 className="font-display text-xl font-bold text-[#202824]">
        Store Profile & Inventory Thresholds
      </h2>
      <div className="mt-4 space-y-4">
        <div>
          <label className="text-xs font-semibold">Store / Orchard Name</label>
          <input
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2 text-sm"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Default Low-Stock Threshold (Units)</label>
            <input
              type="number"
              min={1}
              max={500}
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Near-Expiry Alert Window (Days)</label>
            <input
              type="number"
              min={1}
              max={30}
              value={nearExpiryDaysThreshold}
              onChange={(e) => setNearExpiryDaysThreshold(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#066448]"
        >
          Save Store Settings
        </button>
      </div>
    </form>
  );
};

export const VendorDashboard: React.FC = () => {
  const { user } = useAuth();
  const approvalStatus = user?.vendorProfile?.approvalStatus || 'PENDING';
  const isApproved = approvalStatus === 'APPROVED';

  return (
    <DashboardLayout
      title={user?.vendorProfile?.businessName || 'Vendor Workspace'}
      navItems={vendorNav}
    >
      {!isApproved && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">
              Vendor Account Status: {approvalStatus}
            </p>
            <p className="mt-0.5 text-xs">
              {approvalStatus === 'REJECTED'
                ? `Application rejected: ${user?.vendorProfile?.rejectionReason || 'Contact administrator'}`
                : 'Your store is awaiting administrator approval before you can list products or manage inventory.'}
            </p>
          </div>
        </div>
      )}

      <Routes>
        <Route index element={<VendorOverviewSection />} />
        <Route path="products" element={<VendorProductsSection isApproved={isApproved} />} />
        <Route path="inventory" element={<VendorInventorySection isApproved={isApproved} />} />
        <Route path="orders" element={<VendorOrdersSection isApproved={isApproved} />} />
        <Route path="settings" element={<VendorSettingsView />} />
      </Routes>
    </DashboardLayout>
  );
};
