import { Types } from 'mongoose';
import { InventoryBatch, Order, Product, User, VendorProfile } from '../models';
import { getVendorInventoryOverview } from './inventory.service';

export async function getVendorAnalytics(vendorProfileId: string, startDate?: string, endDate?: string) {
  const vendorObjectId = new Types.ObjectId(vendorProfileId);
  const dateFilter: Record<string, unknown> = {};
  if (startDate || endDate) {
    dateFilter.createdAt = {};
    if (startDate) (dateFilter.createdAt as Record<string, Date>).$gte = new Date(startDate);
    if (endDate) (dateFilter.createdAt as Record<string, Date>).$lte = new Date(endDate);
  }

  const orders = await Order.find({ vendorId: vendorObjectId, ...dateFilter })
    .sort({ createdAt: 1 })
    .lean();

  const nonCancelled = orders.filter(
    (o) => o.status !== 'CANCELLED' && o.status !== 'REFUND_SIMULATED'
  );
  const totalRevenue = Number(
    nonCancelled.reduce((sum, o) => sum + o.totalAmount, 0).toFixed(2)
  );
  const deliveredRevenue = Number(
    nonCancelled
      .filter((o) => o.status === 'DELIVERED')
      .reduce((sum, o) => sum + o.totalAmount, 0)
      .toFixed(2)
  );

  // Daily revenue series (last 14 days or within range)
  const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (const order of nonCancelled) {
    const key = new Date(order.createdAt).toISOString().slice(0, 10);
    const prev = dailyMap.get(key) || { date: key, revenue: 0, orders: 0 };
    prev.revenue = Number((prev.revenue + order.totalAmount).toFixed(2));
    prev.orders += 1;
    dailyMap.set(key, prev);
  }

  // Weekly aggregation
  const weeklyMap = new Map<string, { week: string; revenue: number; orders: number }>();
  for (const order of nonCancelled) {
    const d = new Date(order.createdAt);
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - d.getDay());
    const key = weekStart.toISOString().slice(0, 10);
    const prev = weeklyMap.get(key) || { week: key, revenue: 0, orders: 0 };
    prev.revenue = Number((prev.revenue + order.totalAmount).toFixed(2));
    prev.orders += 1;
    weeklyMap.set(key, prev);
  }

  // Monthly aggregation
  const monthlyMap = new Map<string, { month: string; revenue: number; orders: number }>();
  for (const order of nonCancelled) {
    const key = new Date(order.createdAt).toISOString().slice(0, 7);
    const prev = monthlyMap.get(key) || { month: key, revenue: 0, orders: 0 };
    prev.revenue = Number((prev.revenue + order.totalAmount).toFixed(2));
    prev.orders += 1;
    monthlyMap.set(key, prev);
  }

  // Product-wise sales
  const productSalesMap = new Map<
    string,
    { productId: string; name: string; quantitySold: number; revenue: number }
  >();
  for (const order of nonCancelled) {
    for (const item of order.items) {
      const pid = item.productId.toString();
      const prev = productSalesMap.get(pid) || {
        productId: pid,
        name: item.productName,
        quantitySold: 0,
        revenue: 0,
      };
      prev.quantitySold += item.quantity;
      prev.revenue = Number((prev.revenue + item.lineTotal).toFixed(2));
      productSalesMap.set(pid, prev);
    }
  }

  const products = await Product.find({ vendorId: vendorObjectId }).lean();
  const categoryDistMap = new Map<string, { category: string; stockUnits: number; products: number }>();
  for (const prod of products) {
    const prev = categoryDistMap.get(prod.category) || {
      category: prod.category,
      stockUnits: 0,
      products: 0,
    };
    prev.stockUnits += prod.availableQuantity;
    prev.products += 1;
    categoryDistMap.set(prod.category, prev);
  }

  const inventoryOverview = await getVendorInventoryOverview(vendorProfileId);
  const topProducts = Array.from(productSalesMap.values()).sort((a, b) => b.revenue - a.revenue);

  return {
    summary: {
      totalRevenue,
      deliveredRevenue,
      totalOrders: orders.length,
      activeOrders: nonCancelled.filter((o) => o.status !== 'DELIVERED').length,
      totalProducts: products.length,
      availableStock: inventoryOverview.valuation.totalAvailableUnits,
      lowStockCount: inventoryOverview.lowStockProducts.length,
      nearExpiryCount: inventoryOverview.nearExpiryRecommendations.length,
      expiredCount: inventoryOverview.expiredBatches.length,
    },
    charts: {
      dailyRevenue: Array.from(dailyMap.values()),
      weeklySales: Array.from(weeklyMap.values()),
      monthlySales: Array.from(monthlyMap.values()),
      productWiseSales: topProducts.slice(0, 8),
      inventoryDistribution: Array.from(categoryDistMap.values()),
    },
    bestSellingFruits: topProducts.slice(0, 5),
    recentTransactions: nonCancelled.slice(-10).reverse().map((o) => ({
      orderId: o._id,
      orderNumber: o.orderNumber,
      amount: o.totalAmount,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      status: o.status,
      createdAt: o.createdAt,
    })),
  };
}

export async function getAdminAnalytics() {
  const [
    totalUsers,
    totalCustomers,
    totalVendors,
    pendingVendors,
    totalProducts,
    orders,
    batchesCount,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'CUSTOMER' }),
    VendorProfile.countDocuments(),
    VendorProfile.countDocuments({ approvalStatus: 'PENDING' }),
    Product.countDocuments(),
    Order.find().sort({ createdAt: 1 }).lean(),
    InventoryBatch.countDocuments(),
  ]);

  const activeOrders = orders.filter(
    (o) => o.status !== 'CANCELLED' && o.status !== 'REFUND_SIMULATED'
  );
  const totalRevenue = Number(
    activeOrders.reduce((sum, o) => sum + o.totalAmount, 0).toFixed(2)
  );

  const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
  for (const order of activeOrders) {
    const key = new Date(order.createdAt).toISOString().slice(0, 10);
    const prev = dailyMap.get(key) || { date: key, revenue: 0, orders: 0 };
    prev.revenue = Number((prev.revenue + order.totalAmount).toFixed(2));
    prev.orders += 1;
    dailyMap.set(key, prev);
  }

  const statusBreakdownMap = new Map<string, number>();
  for (const order of orders) {
    statusBreakdownMap.set(order.status, (statusBreakdownMap.get(order.status) || 0) + 1);
  }

  return {
    stats: {
      totalUsers,
      totalCustomers,
      totalVendors,
      pendingVendorApprovals: pendingVendors,
      totalProducts,
      totalOrders: orders.length,
      totalRevenue,
      totalBatches: batchesCount,
    },
    charts: {
      revenueTrend: Array.from(dailyMap.values()),
      ordersByStatus: Array.from(statusBreakdownMap.entries()).map(([status, count]) => ({
        status,
        count,
      })),
    },
  };
}
