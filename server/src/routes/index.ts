import { Router } from 'express';
import adminRoutes from './admin.routes';
import analyticsRoutes from './analytics.routes';
import authRoutes from './auth.routes';
import cartRoutes from './cart.routes';
import inventoryRoutes from './inventory.routes';
import orderRoutes from './order.routes';
import productRoutes from './product.routes';
import userRoutes from './user.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'FreshFlow API',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/orders', orderRoutes);
router.use('/cart', cartRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/analytics', analyticsRoutes);

export default router;
