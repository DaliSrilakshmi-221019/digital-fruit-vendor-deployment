import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { getAdminAnalytics, getVendorAnalytics } from '../services/analytics.service';

export async function vendorAnalyticsHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const { startDate, endDate } = req.query as Record<string, string | undefined>;
  const data = await getVendorAnalytics(req.user!.vendorProfileId!, startDate, endDate);
  res.status(200).json({ success: true, data });
}

export async function adminAnalyticsHandler(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const data = await getAdminAnalytics();
  res.status(200).json({ success: true, data });
}
