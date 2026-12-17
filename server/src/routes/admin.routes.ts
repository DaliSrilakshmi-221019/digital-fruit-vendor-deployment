import { Router } from 'express';
import {
  getAdminAuditLogs,
  getAdminComplaints,
  getAdminDashboard,
  getAdminOrders,
  getAdminProducts,
  getAdminUsers,
  getAdminVendors,
  updateAdminComplaint,
  updateAdminUserStatus,
  updateVendorApproval,
} from '../controllers/admin.controller';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  resolveComplaintSchema,
  userStatusSchema,
  vendorApprovalSchema,
} from '../validators/order.validator';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/dashboard', asyncHandler(getAdminDashboard));
router.get('/users', asyncHandler(getAdminUsers));
router.patch('/users/:id/status', validateBody(userStatusSchema), asyncHandler(updateAdminUserStatus));
router.get('/vendors', asyncHandler(getAdminVendors));
router.patch(
  '/vendors/:id/approval',
  validateBody(vendorApprovalSchema),
  asyncHandler(updateVendorApproval)
);
router.get('/orders', asyncHandler(getAdminOrders));
router.get('/products', asyncHandler(getAdminProducts));
router.get('/complaints', asyncHandler(getAdminComplaints));
router.patch(
  '/complaints/:id',
  validateBody(resolveComplaintSchema),
  asyncHandler(updateAdminComplaint)
);
router.get('/audit-logs', asyncHandler(getAdminAuditLogs));

export default router;
