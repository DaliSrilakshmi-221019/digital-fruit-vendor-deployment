import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Product } from '../models';
import * as inventoryService from '../services/inventory.service';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export async function getInventory(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = await inventoryService.getVendorInventoryOverview(req.user!.vendorProfileId!);
  res.status(200).json({ success: true, data });
}

export async function createBatch(req: AuthenticatedRequest, res: Response): Promise<void> {
  const batch = await inventoryService.createInventoryBatch({
    vendorProfileId: req.user!.vendorProfileId!,
    actorUserId: req.user!.id,
    ...req.body,
  });
  res.status(201).json({
    success: true,
    message: 'Inventory batch added successfully',
    data: batch,
  });
}

export async function updateBatch(req: AuthenticatedRequest, res: Response): Promise<void> {
  const batch = await inventoryService.updateInventoryBatch({
    batchId: req.params.id,
    vendorProfileId: req.user!.vendorProfileId!,
    actorUserId: req.user!.id,
    ...req.body,
  });
  res.status(200).json({
    success: true,
    message: 'Inventory batch updated successfully',
    data: batch,
  });
}

export async function getInventoryAlerts(req: AuthenticatedRequest, res: Response): Promise<void> {
  const overview = await inventoryService.getVendorInventoryOverview(req.user!.vendorProfileId!);
  res.status(200).json({
    success: true,
    data: {
      thresholds: overview.thresholds,
      valuation: overview.valuation,
      lowStockProducts: overview.lowStockProducts,
      nearExpiryRecommendations: overview.nearExpiryRecommendations,
      expiredBatches: overview.expiredBatches,
    },
  });
}

export async function recordWastageHandler(req: AuthenticatedRequest, res: Response): Promise<void> {
  const adjustment = await inventoryService.recordWastage({
    vendorProfileId: req.user!.vendorProfileId!,
    actorUserId: req.user!.id,
    ...req.body,
  });
  res.status(201).json({
    success: true,
    message: 'Stock wastage recorded successfully',
    data: adjustment,
  });
}

export async function applyRecommendedDiscount(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const { productId, discountPercent } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw new NotFoundError('Product not found');
  if (product.vendorId.toString() !== req.user!.vendorProfileId) {
    throw new ForbiddenError('You can only discount your own products');
  }

  product.discountPercent = Math.min(80, Math.max(0, Number(discountPercent) || 0));
  await product.save();

  res.status(200).json({
    success: true,
    message: `Applied ${product.discountPercent}% promotional discount to ${product.name}`,
    data: product,
  });
}
