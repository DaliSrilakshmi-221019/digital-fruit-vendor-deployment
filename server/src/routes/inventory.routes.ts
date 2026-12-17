import { Router } from 'express';
import {
  applyRecommendedDiscount,
  createBatch,
  getInventory,
  getInventoryAlerts,
  recordWastageHandler,
  updateBatch,
} from '../controllers/inventory.controller';
import {
  authenticate,
  authorizeRoles,
  requireApprovedVendor,
} from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import {
  createBatchSchema,
  recordWastageSchema,
  updateBatchSchema,
} from '../validators/product.validator';

const router = Router();

router.use(authenticate, authorizeRoles('VENDOR'), requireApprovedVendor);

router.get('/', asyncHandler(getInventory));
router.get('/alerts', asyncHandler(getInventoryAlerts));
router.post('/batches', validateBody(createBatchSchema), asyncHandler(createBatch));
router.put('/batches/:id', validateBody(updateBatchSchema), asyncHandler(updateBatch));
router.post('/wastage', validateBody(recordWastageSchema), asyncHandler(recordWastageHandler));
router.post('/apply-discount', asyncHandler(applyRecommendedDiscount));

export default router;
