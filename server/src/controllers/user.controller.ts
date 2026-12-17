import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import {
  Address,
  Complaint,
  Notification,
  Product,
  User,
  VendorProfile,
  Wishlist,
} from '../models';
import { NotFoundError } from '../utils/errors';

export async function getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  const user = await User.findById(req.user!.id).lean();
  if (!user) throw new NotFoundError('User not found');

  let vendorProfile = null;
  if (user.role === 'VENDOR') {
    vendorProfile = await VendorProfile.findOne({ userId: user._id }).lean();
  }

  const addresses = await Address.find({ userId: user._id }).sort({ isDefault: -1, createdAt: -1 }).lean();

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        status: user.status,
        createdAt: user.createdAt,
      },
      vendorProfile,
      addresses,
    },
  });
}

export async function updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
  const user = await User.findById(req.user!.id);
  if (!user) throw new NotFoundError('User not found');

  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.phone !== undefined) user.phone = req.body.phone;
  if (req.body.avatarUrl !== undefined) user.avatarUrl = req.body.avatarUrl;
  await user.save();

  let vendorProfile = null;
  if (user.role === 'VENDOR') {
    vendorProfile = await VendorProfile.findOne({ userId: user._id });
    if (vendorProfile) {
      const vpFields = [
        'businessName',
        'description',
        'businessAddress',
        'city',
        'state',
        'pincode',
        'lowStockThreshold',
        'nearExpiryDaysThreshold',
      ] as const;
      for (const field of vpFields) {
        if (req.body[field] !== undefined) {
          (vendorProfile as unknown as Record<string, unknown>)[field] = req.body[field];
        }
      }
      await vendorProfile.save();
    }
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        status: user.status,
      },
      vendorProfile,
    },
  });
}

export async function addAddress(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (req.body.isDefault) {
    await Address.updateMany({ userId: req.user!.id }, { $set: { isDefault: false } });
  }
  const address = await Address.create({ ...req.body, userId: req.user!.id });
  res.status(201).json({ success: true, data: address });
}

export async function deleteAddress(req: AuthenticatedRequest, res: Response): Promise<void> {
  await Address.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  res.status(200).json({ success: true, message: 'Address removed' });
}

export async function getWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
  const wishlist = await Wishlist.findOne({ userId: req.user!.id }).populate({
    path: 'productIds',
    populate: { path: 'vendorId', select: 'businessName city' },
  });
  res.status(200).json({
    success: true,
    data: wishlist ? wishlist.productIds.filter(Boolean) : [],
  });
}

export async function toggleWishlist(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) throw new NotFoundError('Product not found');

  let wishlist = await Wishlist.findOne({ userId: req.user!.id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ userId: req.user!.id, productIds: [product._id] });
    res.status(200).json({ success: true, message: 'Added to wishlist', data: { saved: true } });
    return;
  }

  const exists = wishlist.productIds.some((id) => id.toString() === productId);
  if (exists) {
    wishlist.productIds = wishlist.productIds.filter((id) => id.toString() !== productId);
  } else {
    wishlist.productIds.push(product._id);
  }
  await wishlist.save();

  res.status(200).json({
    success: true,
    message: exists ? 'Removed from wishlist' : 'Added to wishlist',
    data: { saved: !exists },
  });
}

export async function getNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
  const items = await Notification.find({ userId: req.user!.id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  const unreadCount = items.filter((n) => !n.isRead).length;
  res.status(200).json({ success: true, data: { items, unreadCount } });
}

export async function markNotificationRead(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (req.params.id === 'all') {
    await Notification.updateMany({ userId: req.user!.id }, { $set: { isRead: true } });
  } else {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.id },
      { $set: { isRead: true } }
    );
  }
  res.status(200).json({ success: true, message: 'Notifications marked as read' });
}

export async function createComplaint(req: AuthenticatedRequest, res: Response): Promise<void> {
  const complaint = await Complaint.create({
    userId: req.user!.id,
    orderId: req.body.orderId || undefined,
    subject: req.body.subject,
    message: req.body.message,
  });
  res.status(201).json({
    success: true,
    message: 'Complaint submitted for administrator review',
    data: complaint,
  });
}

export async function listMyComplaints(req: AuthenticatedRequest, res: Response): Promise<void> {
  const items = await Complaint.find({ userId: req.user!.id }).sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, data: items });
}
