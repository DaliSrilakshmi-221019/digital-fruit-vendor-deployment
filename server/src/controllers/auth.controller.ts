import bcrypt from 'bcryptjs';
import { Request, Response } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { User, VendorProfile } from '../models';
import { createNotification, recordAuditLog } from '../services/audit.service';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/errors';

function signToken(userId: string, role: string, email: string): string {
  const options: SignOptions = { expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign({ userId, role, email }, env.jwtSecret, options);
}

function setAuthCookie(res: Response, token: string): void {
  res.cookie('freshflow_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req: Request, res: Response): Promise<void> {
  const {
    name,
    email,
    password,
    phone,
    role,
    businessName,
    description,
    businessAddress,
    city,
    state,
    pincode,
    gstOrLicenseNumber,
  } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    passwordHash,
    phone,
    role: role || 'CUSTOMER',
    status: 'ACTIVE',
  });

  let vendorProfile = null;
  if (user.role === 'VENDOR') {
    vendorProfile = await VendorProfile.create({
      userId: user._id,
      businessName,
      ownerName: name,
      description,
      businessAddress,
      city,
      state,
      pincode,
      gstOrLicenseNumber,
      approvalStatus: 'PENDING',
    });

    const admins = await User.find({ role: 'ADMIN' }).lean();
    for (const admin of admins) {
      await createNotification({
        userId: admin._id,
        title: 'New Vendor Application',
        message: `${businessName} (${name}) applied for vendor approval.`,
        type: 'APPROVAL',
        link: '/admin/vendors',
      });
    }
  }

  const token = signToken(user._id.toString(), user.role, user.email);
  setAuthCookie(res, token);

  await recordAuditLog({
    actorId: user._id,
    actorRole: user.role,
    action: 'USER_REGISTERED',
    targetType: 'User',
    targetId: user._id.toString(),
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message:
      user.role === 'VENDOR'
        ? 'Vendor registration submitted. Administrator approval is required before selling.'
        : 'Registration successful',
    data: {
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        status: user.status,
        vendorProfile,
      },
    },
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (user.status === 'SUSPENDED') {
    throw new ForbiddenError('Your account has been suspended. Please contact support.');
  }

  let vendorProfile = null;
  if (user.role === 'VENDOR') {
    vendorProfile = await VendorProfile.findOne({ userId: user._id }).lean();
  }

  const token = signToken(user._id.toString(), user.role, user.email);
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        status: user.status,
        avatarUrl: user.avatarUrl,
        vendorProfile,
      },
    },
  });
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.clearCookie('freshflow_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  const user = await User.findById(req.user!.id).lean();
  if (!user) {
    throw new NotFoundError('User not found');
  }

  let vendorProfile = null;
  if (user.role === 'VENDOR') {
    vendorProfile = await VendorProfile.findOne({ userId: user._id }).lean();
  }

  res.status(200).json({
    success: true,
    data: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      status: user.status,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
      vendorProfile,
    },
  });
}
