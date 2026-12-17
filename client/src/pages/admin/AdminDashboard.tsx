import React, { useCallback, useEffect, useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  MessageSquareWarning,
  Package,
  Store,
  Users,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { DashboardLayout, SidebarNavItem } from '../../layouts/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';
import { Order, Product, User, VendorProfile } from '../../types';

const adminNav: SidebarNavItem[] = [
  { to: '/admin', label: 'Platform Analytics', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/admin/vendors', label: 'Vendor Approvals', icon: <Store className="h-4 w-4" /> },
  { to: '/admin/users', label: 'Users', icon: <Users className="h-4 w-4" /> },
  { to: '/admin/orders', label: 'All Orders', icon: <ClipboardList className="h-4 w-4" /> },
  { to: '/admin/products', label: 'All Products', icon: <Package className="h-4 w-4" /> },
  { to: '/admin/complaints', label: 'Complaints', icon: <MessageSquareWarning className="h-4 w-4" /> },
  { to: '/admin/logs', label: 'Audit Logs', icon: <FileText className="h-4 w-4" /> },
];

interface AdminDashboardData {
  stats: {
    totalUsers: number;
    totalCustomers: number;
    totalVendors: number;
    pendingVendorApprovals: number;
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
  };
  charts: {
    revenueTrend: Array<{ date: string; revenue: number; orders: number }>;
    ordersByStatus: Array<{ status: string; count: number }>;
  };
}

interface ComplaintItem {
  _id: string;
  userId?: { name: string; email: string };
  orderId?: { orderNumber: string };
  subject: string;
  message: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  adminNotes?: string;
  createdAt: string;
}

interface AuditLogItem {
  _id: string;
  actorId?: { name: string; email: string; role: string };
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  createdAt: string;
}

const AdminOverviewSection: React.FC = () => {
  const [data, setData] = useState<AdminDashboardData | null>(null);

  useEffect(() => {
    api
      .get<{ success: boolean; data: AdminDashboardData }>('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .catch(() => undefined);
  }, []);

  if (!data) return <p className="text-sm text-[#526058]">Loading platform analytics...</p>;

  const { stats, charts } = data;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Revenue', value: `₹${stats.totalRevenue}`, accent: 'text-[#087F5B]' },
          { label: 'Total Users', value: stats.totalUsers, accent: 'text-[#202824]' },
          { label: 'Customers', value: stats.totalCustomers, accent: 'text-[#202824]' },
          { label: 'Total Vendors', value: stats.totalVendors, accent: 'text-[#202824]' },
          {
            label: 'Pending Approvals',
            value: stats.pendingVendorApprovals,
            accent: stats.pendingVendorApprovals > 0 ? 'text-amber-700' : 'text-[#202824]',
          },
          { label: 'Total Products', value: stats.totalProducts, accent: 'text-[#202824]' },
          { label: 'Total Orders', value: stats.totalOrders, accent: 'text-[#202824]' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#526058]">
              {kpi.label}
            </p>
            <p className={`tabular-nums mt-2 font-display text-3xl font-extrabold ${kpi.accent}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm">
          <h3 className="font-display text-base font-bold text-[#202824]">
            Platform Gross Merchandise Revenue
          </h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7DF" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#087F5B" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm">
          <h3 className="font-display text-base font-bold text-[#202824]">Orders by Status</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.ordersByStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7DF" />
                <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#14532D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminVendorsSection: React.FC = () => {
  const { showToast } = useToast();
  const [vendors, setVendors] = useState<VendorProfile[]>([]);
  const [rejectTarget, setRejectTarget] = useState<VendorProfile | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Incomplete license or address details');

  const loadVendors = useCallback(async () => {
    const res = await api.get<{ success: boolean; data: VendorProfile[] }>('/admin/vendors');
    setVendors(res.data.data);
  }, []);

  useEffect(() => {
    void loadVendors();
  }, [loadVendors]);

  const approveVendor = async (id: string) => {
    try {
      await api.patch(`/admin/vendors/${id}/approval`, { approvalStatus: 'APPROVED' });
      showToast('Vendor approved! They can now list produce.');
      await loadVendors();
    } catch (err) {
      showToast(getErrorMessage(err, 'Approval failed'), 'error');
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    try {
      await api.patch(`/admin/vendors/${rejectTarget._id}/approval`, {
        approvalStatus: 'REJECTED',
        rejectionReason,
      });
      showToast('Vendor application rejected', 'info');
      setRejectTarget(null);
      await loadVendors();
    } catch (err) {
      showToast(getErrorMessage(err, 'Rejection failed'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold text-[#202824]">Vendor Approvals & Stores</h2>
      <div className="overflow-x-auto rounded-2xl border border-[#E4E7DF] bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E4E7DF] bg-[#FAFAF5] text-xs font-semibold text-[#526058]">
            <tr>
              <th className="px-4 py-3">Business</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7DF]">
            {vendors.map((v) => {
              const owner = typeof v.userId === 'object' ? v.userId : null;
              return (
                <tr key={v._id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#202824]">{v.businessName}</p>
                    <p className="text-xs text-[#526058]">{v.gstOrLicenseNumber || 'No license listed'}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold">{v.ownerName}</p>
                    <p className="text-[#526058]">{owner?.email}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#526058]">
                    {v.city}, {v.state} ({v.pincode})
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={v.approvalStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {v.approvalStatus !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => void approveVendor(v._id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#087F5B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#066448]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </button>
                      )}
                      {v.approvalStatus !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={() => setRejectTarget(v)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title={`Reject ${rejectTarget?.businessName}?`}
        description="The vendor will be notified and prevented from selling until re-approved."
        confirmLabel="Reject Application"
        onConfirm={() => void confirmReject()}
        onCancel={() => setRejectTarget(null)}
      >
        <label className="text-xs font-semibold">Rejection Reason</label>
        <input
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
        />
      </ConfirmDialog>
    </div>
  );
};

const AdminUsersSection: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [targetUser, setTargetUser] = useState<User | null>(null);

  const loadUsers = useCallback(async () => {
    const res = await api.get<{ success: boolean; data: User[] }>('/admin/users');
    setUsers(res.data.data);
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const toggleStatus = async () => {
    if (!targetUser) return;
    const uid = targetUser._id || targetUser.id;
    const nextStatus = targetUser.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await api.patch(`/admin/users/${uid}/status`, { status: nextStatus });
      showToast(`User ${nextStatus.toLowerCase()}`, 'info');
      setTargetUser(null);
      await loadUsers();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update user status'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold text-[#202824]">Platform Users</h2>
      <div className="overflow-x-auto rounded-2xl border border-[#E4E7DF] bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E4E7DF] bg-[#FAFAF5] text-xs font-semibold text-[#526058]">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7DF]">
            {users.map((u) => (
              <tr key={u._id || u.id}>
                <td className="px-4 py-3 font-semibold text-[#202824]">{u.name}</td>
                <td className="px-4 py-3 text-xs text-[#526058]">{u.email}</td>
                <td className="px-4 py-3 text-xs font-bold">{u.role}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  {u.role !== 'ADMIN' && (
                    <button
                      type="button"
                      onClick={() => setTargetUser(u)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        u.status === 'ACTIVE'
                          ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                          : 'bg-[#087F5B] text-white hover:bg-[#066448]'
                      }`}
                    >
                      {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(targetUser)}
        title={
          targetUser?.status === 'ACTIVE'
            ? `Suspend ${targetUser?.name}?`
            : `Reactivate ${targetUser?.name}?`
        }
        description={
          targetUser?.status === 'ACTIVE'
            ? 'Suspended users cannot sign in or access protected APIs.'
            : 'Restores account access immediately.'
        }
        variant={targetUser?.status === 'ACTIVE' ? 'danger' : 'primary'}
        confirmLabel={targetUser?.status === 'ACTIVE' ? 'Suspend Account' : 'Reactivate Account'}
        onConfirm={() => void toggleStatus()}
        onCancel={() => setTargetUser(null)}
      />
    </div>
  );
};

const AdminOrdersSection: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    api
      .get<{ success: boolean; data: Order[] }>('/admin/orders')
      .then((res) => setOrders(res.data.data))
      .catch(() => undefined);
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold text-[#202824]">All Marketplace Orders</h2>
      <div className="overflow-x-auto rounded-2xl border border-[#E4E7DF] bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E4E7DF] bg-[#FAFAF5] text-[#526058]">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7DF]">
            {orders.map((o) => (
              <tr key={o._id}>
                <td className="px-4 py-3 font-bold text-[#202824]">{o.orderNumber}</td>
                <td className="px-4 py-3">
                  {typeof o.customerId === 'object' ? o.customerId.name : o.deliveryAddress.fullName}
                </td>
                <td className="px-4 py-3">
                  {typeof o.vendorId === 'object' ? o.vendorId.businessName : 'Vendor'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="tabular-nums px-4 py-3 text-right font-bold text-[#087F5B]">
                  ₹{o.totalAmount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const AdminProductsSection: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => {
    api
      .get<{ success: boolean; data: Product[] }>('/admin/products')
      .then((res) => setProducts(res.data.data))
      .catch(() => undefined);
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold text-[#202824]">All Platform Products</h2>
      <div className="overflow-x-auto rounded-2xl border border-[#E4E7DF] bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E4E7DF] bg-[#FAFAF5] text-[#526058]">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7DF]">
            {products.map((p) => (
              <tr key={p._id}>
                <td className="px-4 py-3 font-bold text-[#202824]">{p.name}</td>
                <td className="px-4 py-3">
                  {typeof p.vendorId === 'object' ? p.vendorId.businessName : 'Vendor'}
                </td>
                <td className="px-4 py-3">{p.category}</td>
                <td className="tabular-nums px-4 py-3">
                  ₹{p.pricePerUnit}/{p.unit}
                </td>
                <td className="tabular-nums px-4 py-3">
                  {p.availableQuantity} {p.unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const AdminComplaintsSection: React.FC = () => {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);

  const loadComplaints = useCallback(async () => {
    const res = await api.get<{ success: boolean; data: ComplaintItem[] }>('/admin/complaints');
    setComplaints(res.data.data);
  }, []);

  useEffect(() => {
    void loadComplaints();
  }, [loadComplaints]);

  const resolveComplaint = async (id: string, status: 'IN_REVIEW' | 'RESOLVED') => {
    await api.patch(`/admin/complaints/${id}`, {
      status,
      adminNotes: `Marked ${status.toLowerCase()} by administrator`,
    });
    showToast(`Complaint updated to ${status}`);
    await loadComplaints();
  };

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold text-[#202824]">Customer Complaints</h2>
      <div className="space-y-3">
        {complaints.map((c) => (
          <div key={c._id} className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-display font-bold text-[#202824]">{c.subject}</p>
                <p className="text-xs text-[#526058]">
                  From {c.userId?.name || 'User'} ({c.userId?.email}) • Order:{' '}
                  {c.orderId?.orderNumber || 'General'}
                </p>
              </div>
              <StatusBadge status={c.status} />
            </div>
            <p className="mt-2 text-sm text-[#526058]">{c.message}</p>
            {c.status !== 'RESOLVED' && (
              <div className="mt-3 flex gap-2">
                {c.status === 'OPEN' && (
                  <button
                    type="button"
                    onClick={() => void resolveComplaint(c._id, 'IN_REVIEW')}
                    className="rounded-lg border border-[#D8DDD3] px-3 py-1.5 text-xs font-semibold"
                  >
                    Mark In Review
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void resolveComplaint(c._id, 'RESOLVED')}
                  className="rounded-lg bg-[#087F5B] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Mark Resolved
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const AdminAuditLogsSection: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  useEffect(() => {
    api
      .get<{ success: boolean; data: AuditLogItem[] }>('/admin/audit-logs')
      .then((res) => setLogs(res.data.data))
      .catch(() => undefined);
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-bold text-[#202824]">Security & Audit Logs</h2>
      <div className="overflow-x-auto rounded-2xl border border-[#E4E7DF] bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E4E7DF] bg-[#FAFAF5] text-[#526058]">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7DF]">
            {logs.map((log) => (
              <tr key={log._id}>
                <td className="px-4 py-3 text-[#526058]">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="px-4 py-3 font-semibold">
                  {log.actorId?.name || 'System'} ({log.actorRole})
                </td>
                <td className="px-4 py-3 font-bold text-[#087F5B]">{log.action}</td>
                <td className="px-4 py-3 text-[#526058]">
                  {log.targetType} {log.targetId ? `#${log.targetId.slice(-6)}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminDashboard: React.FC = () => (
  <DashboardLayout title="Administrator Console" navItems={adminNav}>
    <Routes>
      <Route index element={<AdminOverviewSection />} />
      <Route path="vendors" element={<AdminVendorsSection />} />
      <Route path="users" element={<AdminUsersSection />} />
      <Route path="orders" element={<AdminOrdersSection />} />
      <Route path="products" element={<AdminProductsSection />} />
      <Route path="complaints" element={<AdminComplaintsSection />} />
      <Route path="logs" element={<AdminAuditLogsSection />} />
    </Routes>
  </DashboardLayout>
);
