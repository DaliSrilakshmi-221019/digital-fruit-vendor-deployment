import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, UserRole, VendorProfile } from '../models';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface AuthPayload {
  userId: string;
  role: UserRole;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    status: string;
    vendorProfileId?: string;
    vendorApprovalStatus?: string;
  };
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const cookieToken = req.cookies?.freshflow_token as string | undefined;
    const token = bearerToken || cookieToken;

    if (!token) {
      throw new UnauthorizedError('Authentication token is missing');
    }

    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    const user = await User.findById(decoded.userId).lean();
    if (!user) {
      throw new UnauthorizedError('User account no longer exists');
    }
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenError('Your account has been suspended. Contact an administrator.');
    }

    let vendorProfileId: string | undefined;
    let vendorApprovalStatus: string | undefined;
    if (user.role === 'VENDOR') {
      const vp = await VendorProfile.findOne({ userId: user._id }).lean();
      if (vp) {
        vendorProfileId = vp._id.toString();
        vendorApprovalStatus = vp.approvalStatus;
      }
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      vendorProfileId,
      vendorApprovalStatus,
    };

    next();
  } catch (err) {
    if (err instanceof UnauthorizedError || err instanceof ForbiddenError) {
      next(err);
      return;
    }
    next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}

export function authorizeRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError(`Role ${req.user.role} is not authorized to access this resource`));
      return;
    }
    next();
  };
}

export function requireApprovedVendor(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user || req.user.role !== 'VENDOR') {
    next(new ForbiddenError('Vendor role required'));
    return;
  }
  if (!req.user.vendorProfileId) {
    next(new ForbiddenError('Vendor profile not found'));
    return;
  }
  if (req.user.vendorApprovalStatus !== 'APPROVED') {
    next(
      new ForbiddenError(
        `Vendor account is currently ${req.user.vendorApprovalStatus || 'PENDING'} admin approval`
      )
    );
    return;
  }
  next();
}
