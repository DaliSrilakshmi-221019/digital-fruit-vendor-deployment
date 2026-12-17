import React, { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Clock, DollarSign, Package, ShoppingBag, TrendingUp } from 'lucide-react';
import { SkeletonStat } from '../../components/SkeletonCard';
import { StatusBadge } from '../../components/StatusBadge';
import { api } from '../../services/api';

interface VendorAnalyticsData {
  summary: {
    totalRevenue: number;
    deliveredRevenue: number;
    totalOrders: number;
    activeOrders: number;
    totalProducts: number;
    availableStock: number;
    lowStockCount: number;
    nearExpiryCount: number;
    expiredCount: number;
  };
  charts: {
    dailyRevenue: Array<{ date: string; revenue: number; orders: number }>;
    weeklySales: Array<{ week: string; revenue: number; orders: number }>;
    monthlySales: Array<{ month: string; revenue: number; orders: number }>;
    productWiseSales: Array<{ productId: string; name: string; quantitySold: number; revenue: number }>;
    inventoryDistribution: Array<{ category: string; stockUnits: number; products: number }>;
  };
  bestSellingFruits: Array<{ productId: string; name: string; quantitySold: number; revenue: number }>;
  recentTransactions: Array<{
    orderId: string;
    orderNumber: string;
    amount: number;
    paymentMethod: string;
    paymentStatus: string;
    status: string;
    createdAt: string;
  }>;
}

const PIE_COLORS = ['#087F5B', '#14532D', '#2F9E44', '#74B816', '#D9F99D', '#F59F00', '#0CA678'];

export const VendorOverviewSection: React.FC = () => {
  const [data, setData] = useState<VendorAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [chartTab, setChartTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      const res = await api.get<{ success: boolean; data: VendorAnalyticsData }>(
        `/analytics/vendor?${params.toString()}`
      );
      setData(res.data.data);
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (loading && !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonStat key={i} />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const { summary, charts } = data;
  const activeSeries =
    chartTab === 'daily'
      ? charts.dailyRevenue
      : chartTab === 'weekly'
        ? charts.weeklySales
        : charts.monthlySales;
  const xKey = chartTab === 'daily' ? 'date' : chartTab === 'weekly' ? 'week' : 'month';

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E7DF] bg-white p-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#202824]">
            Performance & Sales Analytics
          </h2>
          <p className="text-xs text-[#526058]">
            Filter revenue, top-selling fruits, and inventory distribution by date range.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            aria-label="Report start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-xl border border-[#D8DDD3] px-3 py-2"
          />
          <span className="text-[#526058]">to</span>
          <input
            type="date"
            aria-label="Report end date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-xl border border-[#D8DDD3] px-3 py-2"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="font-semibold text-[#087F5B] hover:underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          {
            label: 'Total Revenue',
            value: `₹${summary.totalRevenue}`,
            icon: <DollarSign className="h-4 w-4 text-[#087F5B]" />,
            accent: 'text-[#087F5B]',
          },
          {
            label: 'Total Orders',
            value: summary.totalOrders,
            icon: <ShoppingBag className="h-4 w-4 text-[#087F5B]" />,
            accent: 'text-[#202824]',
          },
          {
            label: 'Total Products',
            value: summary.totalProducts,
            icon: <Package className="h-4 w-4 text-[#087F5B]" />,
            accent: 'text-[#202824]',
          },
          {
            label: 'Available Stock',
            value: `${summary.availableStock} units`,
            icon: <TrendingUp className="h-4 w-4 text-[#087F5B]" />,
            accent: 'text-[#202824]',
          },
          {
            label: 'Low-Stock Alerts',
            value: summary.lowStockCount,
            icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
            accent: summary.lowStockCount > 0 ? 'text-amber-700' : 'text-[#202824]',
          },
          {
            label: 'Near-Expiry Lots',
            value: summary.nearExpiryCount,
            icon: <Clock className="h-4 w-4 text-orange-600" />,
            accent: summary.nearExpiryCount > 0 ? 'text-orange-700' : 'text-[#202824]',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-[#E4E7DF] bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#526058]">{kpi.label}</span>
              <div className="rounded-lg bg-[#E6F4EF] p-1.5">{kpi.icon}</div>
            </div>
            <p className={`tabular-nums mt-2 font-display text-2xl font-extrabold ${kpi.accent}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Revenue & Sales Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#202824]">Revenue Trend</h3>
            <div className="flex rounded-xl border border-[#E4E7DF] bg-[#FAFAF5] p-1 text-xs font-semibold">
              {(['daily', 'weekly', 'monthly'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setChartTab(tab)}
                  className={`rounded-lg px-3 py-1 capitalize ${
                    chartTab === tab ? 'bg-[#087F5B] text-white' : 'text-[#526058]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              {chartTab === 'daily' ? (
                <AreaChart data={activeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E7DF" />
                  <XAxis dataKey={xKey} tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#087F5B"
                    fill="#087F5B"
                    fillOpacity={0.16}
                    strokeWidth={2}
                  />
                </AreaChart>
              ) : (
                <BarChart data={activeSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E7DF" />
                  <XAxis dataKey={xKey} tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#087F5B" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm lg:col-span-5">
          <h3 className="font-display text-base font-bold text-[#202824]">
            Inventory Distribution by Category
          </h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.inventoryDistribution}
                  dataKey="stockUnits"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={82}
                  label={({ category }) => category}
                >
                  {charts.inventoryDistribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Product-wise Sales & Best-Selling Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm lg:col-span-6">
          <h3 className="font-display text-base font-bold text-[#202824]">
            Product-Wise Sales (Revenue ₹)
          </h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.productWiseSales} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7DF" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#14532D" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm lg:col-span-6">
          <h3 className="font-display text-base font-bold text-[#202824]">Recent Transactions</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E4E7DF] text-[#526058]">
                  <th className="pb-2">Order #</th>
                  <th className="pb-2">Method</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7DF]">
                {data.recentTransactions.map((tx) => (
                  <tr key={tx.orderId}>
                    <td className="py-2.5 font-semibold text-[#202824]">{tx.orderNumber}</td>
                    <td className="py-2.5 text-[#526058]">{tx.paymentMethod.replace('_', ' ')}</td>
                    <td className="py-2.5">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="tabular-nums py-2.5 text-right font-bold text-[#087F5B]">
                      ₹{tx.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
