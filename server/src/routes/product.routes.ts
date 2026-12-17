import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  listVendorProducts,
  updateProduct,
  uploadProductImageHandler,
} from '../controllers/product.controller';
import {
  authenticate,
  authorizeRoles,
  requireApprovedVendor,
} from '../middleware/auth.middleware';
import { uploadProductImage } from '../middleware/upload.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { createProductSchema, updateProductSchema } from '../validators/product.validator';

const router = Router();

router.get('/', asyncHandler(listProducts));
router.get(
  '/vendor/mine',
  authenticate,
  authorizeRoles('VENDOR'),
  asyncHandler(listVendorProducts)
);
router.post(
  '/upload-image',
  authenticate,
  authorizeRoles('VENDOR', 'ADMIN'),
  uploadProductImage.single('image'),
  asyncHandler(uploadProductImageHandler)
);
router.get('/:id', asyncHandler(getProductById));
router.post(
  '/',
  authenticate,
  authorizeRoles('VENDOR'),
  requireApprovedVendor,
  validateBody(createProductSchema),
  asyncHandler(createProduct)
);
router.put(
  '/:id',
  authenticate,
  authorizeRoles('VENDOR', 'ADMIN'),
  validateBody(updateProductSchema),
  asyncHandler(updateProduct)
);
router.delete(
  '/:id',
  authenticate,
  authorizeRoles('VENDOR', 'ADMIN'),
  asyncHandler(deleteProduct)
);

export default router;
