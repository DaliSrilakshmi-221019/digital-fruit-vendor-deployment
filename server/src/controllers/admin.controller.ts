import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import {
  AuditLog,
  Complaint,
  Order,
  Product,
  User,
  VendorProfile,
} from '../models';
import { getAdminAnalytics } from '../services/analytics.service';
import { createNotification, recordAuditLog } from '../services/audit.service';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';

export async function getAdminDashboard(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const analytics = await getAdminAnalytics();
  const [recentLogs, pendingVendors, openComplaints] = await Promise.all([
    AuditLog.find().populate('actorId', 'name email role').sort({ createdAt: -1 }).limit(15).lean(),
    VendorProfile.find({ approvalStatus: 'PENDING' })
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 })
      .lean(),
    Complaint.find({ status: { $ne: 'RESOLVED' } })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      ...analytics,
      pendingVendors,
      openComplaints,
      recentLogs,
    },
  });
}

export async function getAdminUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { role, status, search } = req.query as Record<string, string | undefined>;
  const filter: Record<string, unknown> = {};
  if (role && role !== 'ALL') filter.role = role;
  if (status && status !== 'ALL') filter.status = status;
  if (search && search.trim()) {
    const safeRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: safeRegex }, { email: safeRegex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, data: users });
}

export async function updateAdminUserStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (req.params.id === req.user!.id) {
    throw new ForbiddenError('Administrators cannot suspend their own account');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new NotFoundError('User not found');

  user.status = req.body.status;
  await user.save();

  await recordAuditLog({
    actorId: req.user!.id,
    actorRole: 'ADMIN',
    action: `USER_STATUS_${user.status}`,
    targetType: 'User',
    targetId: user._id.toString(),
    details: { email: user.email, status: user.status },
  });

  res.status(200).json({
    success: true,
    message: `User account ${user.status === 'SUSPENDED' ? 'suspended' : 'reactivated'}`,
    data: user,
  });
}

export async function getAdminVendors(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { status } = req.query as Record<string, string | undefined>;
  const filter: Record<string, unknown> = {};
  if (status && status !== 'ALL') filter.approvalStatus = status;

  const vendors = await VendorProfile.find(filter)
    .populate('userId', 'name email phone status createdAt')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: vendors });
}

export async function updateVendorApproval(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const { approvalStatus, rejectionReason } = req.body as {
    approvalStatus: 'APPROVED' | 'REJECTED';
    rejectionReason?: string;
  };

  const vendor = await VendorProfile.findById(req.params.id);
  if (!vendor) throw new NotFoundError('Vendor profile not found');

  if (approvalStatus === 'REJECTED' && !rejectionReason) {
    throw new BadRequestError('Please provide a rejection reason');
  }

  vendor.approvalStatus = approvalStatus;
  vendor.rejectionReason = approvalStatus === 'REJECTED' ? rejectionReason : undefined;
  vendor.approvedBy = approvalStatus === 'APPROVED' ? (req.user!.id as never) : undefined;
  vendor.approvedAt = approvalStatus === 'APPROVED' ? new Date() : undefined;
  await vendor.save();

  await createNotification({
    userId: vendor.userId,
    title:
      approvalStatus === 'APPROVED'
        ? 'Vendor Store Approved!'
        : 'Vendor Application Rejected',
    message:
      approvalStatus === 'APPROVED'
        ? `Congratulations! ${vendor.businessName} is now approved to sell on FreshFlow.`
        : `Your application was rejected: ${rejectionReason}`,
    type: 'APPROVAL',
    link: '/vendor',
  });

  await recordAuditLog({
    actorId: req.user!.id,
    actorRole: 'ADMIN',
    action: `VENDOR_${approvalStatus}`,
    targetType: 'VendorProfile',
    targetId: vendor._id.toString(),
    details: { businessName: vendor.businessName, rejectionReason },
  });

  res.status(200).json({
    success: true,
    message: `Vendor ${approvalStatus.toLowerCase()} successfully`,
    data: vendor,
  });
}

export async function getAdminOrders(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { status } = req.query as Record<string, string | undefined>;
  const filter: Record<string, unknown> = {};
  if (status && status !== 'ALL') filter.status = status;

  const orders = await Order.find(filter)
    .populate('customerId', 'name email')
    .populate('vendorId', 'businessName city')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.status(200).json({ success: true, data: orders });
}

export async function getAdminProducts(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const products = await Product.find()
    .populate('vendorId', 'businessName city approvalStatus')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({ success: true, data: products });
}

export async function getAdminComplaints(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const complaints = await Complaint.find()
    .populate('userId', 'name email role')
    .populate('orderId', 'orderNumber status totalAmount')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({ success: true, data: complaints });
}

export async function updateAdminComplaint(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw new NotFoundError('Complaint not found');

  complaint.status = req.body.status;
  if (req.body.adminNotes !== undefined) complaint.adminNotes = req.body.adminNotes;
  await complaint.save();

  await recordAuditLog({
    actorId: req.user!.id,
    actorRole: 'ADMIN',
    action: `COMPLAINT_${complaint.status}`,
    targetType: 'Complaint',
    targetId: complaint._id.toString(),
  });

  res.status(200).json({ success: true, message: 'Complaint updated', data: complaint });
}

export async function getAdminAuditLogs(_req: AuthenticatedRequest, res: Response): Promise<void> {
  const logs = await AuditLog.find()
    .populate('actorId', 'name email role')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.status(200).json({ success: true, data: logs });
}
