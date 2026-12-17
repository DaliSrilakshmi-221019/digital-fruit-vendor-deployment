import { Router } from 'express';
import {
  addAddress,
  createComplaint,
  deleteAddress,
  getNotifications,
  getProfile,
  getWishlist,
  listMyComplaints,
  markNotificationRead,
  toggleWishlist,
  updateProfile,
} from '../controllers/user.controller';
import { authenticate, authorizeRoles } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { updateProfileSchema } from '../validators/auth.validator';
import { addressSchema, complaintSchema } from '../validators/order.validator';

const router = Router();

router.use(authenticate);

router.get('/profile', asyncHandler(getProfile));
router.put('/profile', validateBody(updateProfileSchema), asyncHandler(updateProfile));
router.post('/addresses', validateBody(addressSchema), asyncHandler(addAddress));
router.delete('/addresses/:id', asyncHandler(deleteAddress));
router.get('/wishlist', authorizeRoles('CUSTOMER'), asyncHandler(getWishlist));
router.post('/wishlist/:productId', authorizeRoles('CUSTOMER'), asyncHandler(toggleWishlist));
router.get('/notifications', asyncHandler(getNotifications));
router.patch('/notifications/:id/read', asyncHandler(markNotificationRead));
router.get('/complaints', asyncHandler(listMyComplaints));
router.post('/complaints', validateBody(complaintSchema), asyncHandler(createComplaint));

export default router;
