import { Router } from 'express';
import {
  adminAnalyticsHandler,
  vendorAnalyticsHandler,
} from '../controllers/analytics.controller';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.get('/vendor', authenticate, authorizeRoles('VENDOR'), asyncHandler(vendorAnalyticsHandler));
router.get('/admin', authenticate, authorizeRoles('ADMIN'), asyncHandler(adminAnalyticsHandler));

export default router;
