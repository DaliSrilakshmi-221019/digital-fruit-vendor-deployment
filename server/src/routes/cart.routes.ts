import { Router } from 'express';
import {
  addCartItem,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cart.controller';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { cartItemSchema, updateCartItemSchema } from '../validators/order.validator';

const router = Router();

router.use(authenticate, authorizeRoles('CUSTOMER'));

router.get('/', asyncHandler(getCart));
router.post('/items', validateBody(cartItemSchema), asyncHandler(addCartItem));
router.put('/items/:productId', validateBody(updateCartItemSchema), asyncHandler(updateCartItem));
router.delete('/items/:productId', asyncHandler(removeCartItem));

export default router;
