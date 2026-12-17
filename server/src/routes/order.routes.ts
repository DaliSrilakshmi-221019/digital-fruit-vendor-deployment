import { Router } from 'express';
import {
  cancelOrderHandler,
  createOrder,
  getOrderById,
  listOrders,
  updateOrderStatusHandler,
} from '../controllers/order.controller';
import {
  authenticate,
  authorizeRoles,
  requireApprovedVendor,
} from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  cancelOrderSchema,
  createOrderSchema,
  updateOrderStatusSchema,
} from '../validators/order.validator';

const router = Router();

router.use(authenticate);

router.post('/', authorizeRoles('CUSTOMER'), validateBody(createOrderSchema), asyncHandler(createOrder));
router.get('/', asyncHandler(listOrders));
router.get('/:id', asyncHandler(getOrderById));
router.patch(
  '/:id/status',
  authorizeRoles('VENDOR'),
  requireApprovedVendor,
  validateBody(updateOrderStatusSchema),
  asyncHandler(updateOrderStatusHandler)
);
router.post(
  '/:id/cancel',
  authorizeRoles('CUSTOMER', 'ADMIN'),
  validateBody(cancelOrderSchema),
  asyncHandler(cancelOrderHandler)
);

export default router;
