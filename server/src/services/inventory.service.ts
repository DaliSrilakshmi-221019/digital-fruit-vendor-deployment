import { ClientSession, Types } from 'mongoose';
import {
  BatchStatus,
  IInventoryBatch,
  IPromoDiscountRule,
  InventoryBatch,
  Product,
  StockAdjustment,
  VendorProfile,
} from '../models';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';

export type RiskLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface ExpiryRecommendation {
  batchId: string;
  batchNumber: string;
  productId: string;
  productName: string;
  unit: string;
  remainingQuantity: number;
  expectedExpiryDate: Date;
  daysRemaining: number;
  riskLevel: RiskLevel;
  recommendedDiscountPercent: number;
  recommendedAction: string;
  currentPrice: number;
  suggestedPromoPrice: number;
  estimatedAtRiskValue: number;
}

export function computeDaysRemaining(expiryDate: Date, referenceDate = new Date()): number {
  const diffMs = new Date(expiryDate).getTime() - referenceDate.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function evaluateBatchStatus(
  remainingQuantity: number,
  expectedExpiryDate: Date,
  lowStockThreshold: number,
  nearExpiryDaysThreshold: number,
  referenceDate = new Date()
): BatchStatus {
  if (remainingQuantity <= 0) return 'DEPLETED';
  const daysRemaining = computeDaysRemaining(expectedExpiryDate, referenceDate);
  if (daysRemaining <= 0) return 'EXPIRED';
  if (daysRemaining <= nearExpiryDaysThreshold) return 'NEAR_EXPIRY';
  if (remainingQuantity <= lowStockThreshold) return 'LOW_STOCK';
  return 'ACTIVE';
}

export function evaluateDiscountRule(
  daysRemaining: number,
  rules: IPromoDiscountRule[],
  nearExpiryThreshold: number
): { riskLevel: RiskLevel; recommendedDiscountPercent: number; recommendedAction: string } {
  if (daysRemaining <= 0) {
    return {
      riskLevel: 'CRITICAL',
      recommendedDiscountPercent: 0,
      recommendedAction: 'Expired batch: write off stock and record wastage immediately',
    };
  }

  const sortedRules = [...rules].sort((a, b) => a.daysRemainingLte - b.daysRemainingLte);
  const matched = sortedRules.find((r) => daysRemaining <= r.daysRemainingLte);

  if (matched) {
    return {
      riskLevel: daysRemaining <= 1 ? 'CRITICAL' : 'HIGH',
      recommendedDiscountPercent: matched.discountPercent,
      recommendedAction: `Apply ${matched.discountPercent}% clearance discount (${daysRemaining} day${
        daysRemaining === 1 ? '' : 's'
      } shelf-life left)`,
    };
  }

  if (daysRemaining <= nearExpiryThreshold + 2) {
    return {
      riskLevel: 'MEDIUM',
      recommendedDiscountPercent: 5,
      recommendedAction: 'Prioritize in FEFO dispatch and monitor daily sell-through',
    };
  }

  return {
    riskLevel: 'LOW',
    recommendedDiscountPercent: 0,
    recommendedAction: 'Healthy shelf life',
  };
}

export async function syncProductStockFromBatches(
  productId: string | Types.ObjectId,
  session?: ClientSession
): Promise<number> {
  const now = new Date();
  const batches = await InventoryBatch.find({
    productId,
    remainingQuantity: { $gt: 0 },
    expectedExpiryDate: { $gt: now },
  }).session(session ?? null);

  const totalAvailable = batches.reduce((sum, b) => sum + b.remainingQuantity, 0);
  await Product.findByIdAndUpdate(
    productId,
    { availableQuantity: totalAvailable },
    { session: session ?? undefined }
  );
  return totalAvailable;
}

export async function getVendorInventoryOverview(vendorProfileId: string) {
  const vendor = await VendorProfile.findById(vendorProfileId).lean();
  if (!vendor) throw new NotFoundError('Vendor profile not found');

  const now = new Date();
  const products = await Product.find({ vendorId: vendorProfileId }).lean();
  const batches = await InventoryBatch.find({ vendorId: vendorProfileId })
    .populate('productId', 'name unit category pricePerUnit discountPercent lowStockThreshold')
    .sort({ expectedExpiryDate: 1 })
    .lean();

  const lowStockProducts = products.filter(
    (p) => p.availableQuantity <= (p.lowStockThreshold || vendor.lowStockThreshold)
  );

  const nearExpiryRecommendations: ExpiryRecommendation[] = [];
  const expiredBatches: ExpiryRecommendation[] = [];

  let totalCostValuation = 0;
  let totalRetailValuation = 0;
  let atRiskValuation = 0;
  let expiredValuation = 0;

  for (const batch of batches) {
    const productDoc = batch.productId as unknown as {
      _id: Types.ObjectId;
      name: string;
      unit: string;
      pricePerUnit: number;
      lowStockThreshold?: number;
    } | null;
    if (!productDoc) continue;

    const daysRemaining = computeDaysRemaining(batch.expectedExpiryDate, now);
    const evalStatus = evaluateBatchStatus(
      batch.remainingQuantity,
      batch.expectedExpiryDate,
      productDoc.lowStockThreshold || vendor.lowStockThreshold,
      vendor.nearExpiryDaysThreshold,
      now
    );

    if (batch.remainingQuantity > 0) {
      const costVal = batch.remainingQuantity * batch.costPrice;
      const retailVal = batch.remainingQuantity * batch.sellingPrice;

      if (daysRemaining <= 0) {
        expiredValuation += costVal;
      } else {
        totalCostValuation += costVal;
        totalRetailValuation += retailVal;
        if (daysRemaining <= vendor.nearExpiryDaysThreshold) {
          atRiskValuation += retailVal;
        }
      }
    }

    if (batch.remainingQuantity > 0 && (daysRemaining <= vendor.nearExpiryDaysThreshold || daysRemaining <= 0)) {
      const ruleEval = evaluateDiscountRule(
        daysRemaining,
        vendor.promoDiscountRules,
        vendor.nearExpiryDaysThreshold
      );
      const promoPrice = Number(
        (batch.sellingPrice * (1 - ruleEval.recommendedDiscountPercent / 100)).toFixed(2)
      );

      const item: ExpiryRecommendation = {
        batchId: batch._id.toString(),
        batchNumber: batch.batchNumber,
        productId: productDoc._id.toString(),
        productName: productDoc.name,
        unit: productDoc.unit,
        remainingQuantity: batch.remainingQuantity,
        expectedExpiryDate: batch.expectedExpiryDate,
        daysRemaining,
        riskLevel: ruleEval.riskLevel,
        recommendedDiscountPercent: ruleEval.recommendedDiscountPercent,
        recommendedAction: ruleEval.recommendedAction,
        currentPrice: batch.sellingPrice,
        suggestedPromoPrice: promoPrice,
        estimatedAtRiskValue: Number((batch.remainingQuantity * batch.sellingPrice).toFixed(2)),
      };

      if (daysRemaining <= 0 || evalStatus === 'EXPIRED') {
        expiredBatches.push(item);
      } else {
        nearExpiryRecommendations.push(item);
      }
    }
  }

  const recentAdjustments = await StockAdjustment.find({ vendorId: vendorProfileId })
    .populate('productId', 'name unit')
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  return {
    thresholds: {
      lowStockThreshold: vendor.lowStockThreshold,
      nearExpiryDaysThreshold: vendor.nearExpiryDaysThreshold,
      promoDiscountRules: vendor.promoDiscountRules,
    },
    valuation: {
      totalCostValuation: Number(totalCostValuation.toFixed(2)),
      totalRetailValuation: Number(totalRetailValuation.toFixed(2)),
      atRiskValuation: Number(atRiskValuation.toFixed(2)),
      expiredValuation: Number(expiredValuation.toFixed(2)),
      totalAvailableUnits: products.reduce((sum, p) => sum + p.availableQuantity, 0),
    },
    lowStockProducts,
    nearExpiryRecommendations,
    expiredBatches,
    batches,
    recentAdjustments,
  };
}

export async function createInventoryBatch(params: {
  vendorProfileId: string;
  actorUserId: string;
  productId: string;
  batchNumber: string;
  quantityReceived: number;
  remainingQuantity?: number;
  procurementDate: string;
  expectedExpiryDate: string;
  costPrice: number;
  sellingPrice: number;
  notes?: string;
}) {
  const product = await Product.findById(params.productId);
  if (!product) throw new NotFoundError('Product not found');
  if (product.vendorId.toString() !== params.vendorProfileId) {
    throw new ForbiddenError('You can only add inventory batches for your own products');
  }

  const vendor = await VendorProfile.findById(params.vendorProfileId).lean();
  if (!vendor) throw new NotFoundError('Vendor profile not found');

  const procDate = new Date(params.procurementDate);
  const expDate = new Date(params.expectedExpiryDate);
  if (Number.isNaN(procDate.getTime()) || Number.isNaN(expDate.getTime())) {
    throw new BadRequestError('Invalid procurement or expiry date');
  }
  if (expDate <= procDate) {
    throw new BadRequestError('Expected expiry date must be after procurement date');
  }

  const remaining = params.remainingQuantity ?? params.quantityReceived;
  if (remaining > params.quantityReceived) {
    throw new BadRequestError('Remaining quantity cannot exceed quantity received');
  }

  const status = evaluateBatchStatus(
    remaining,
    expDate,
    product.lowStockThreshold || vendor.lowStockThreshold,
    vendor.nearExpiryDaysThreshold
  );

  const prevQty = product.availableQuantity;
  const batch = await InventoryBatch.create({
    productId: product._id,
    vendorId: product.vendorId,
    batchNumber: params.batchNumber,
    quantityReceived: params.quantityReceived,
    remainingQuantity: remaining,
    procurementDate: procDate,
    expectedExpiryDate: expDate,
    costPrice: params.costPrice,
    sellingPrice: params.sellingPrice,
    status,
    notes: params.notes,
  });

  // Only add non-expired stock to product.availableQuantity
  const newQty = await syncProductStockFromBatches(product._id);

  await StockAdjustment.create({
    productId: product._id,
    vendorId: product.vendorId,
    batchId: batch._id,
    performedBy: params.actorUserId,
    type: 'RESTOCK',
    quantityDelta: newQty - prevQty,
    previousQuantity: prevQty,
    newQuantity: newQty,
    reason: `Added batch ${batch.batchNumber} (${remaining} units)`,
  });

  return batch;
}

export async function updateInventoryBatch(params: {
  batchId: string;
  vendorProfileId: string;
  actorUserId: string;
  remainingQuantity?: number;
  expectedExpiryDate?: string;
  costPrice?: number;
  sellingPrice?: number;
  notes?: string;
}) {
  const batch = await InventoryBatch.findById(params.batchId);
  if (!batch) throw new NotFoundError('Inventory batch not found');
  if (batch.vendorId.toString() !== params.vendorProfileId) {
    throw new ForbiddenError('You can only update your own inventory batches');
  }

  const product = await Product.findById(batch.productId);
  const vendor = await VendorProfile.findById(params.vendorProfileId).lean();
  if (!product || !vendor) throw new NotFoundError('Related product or vendor not found');

  const prevQty = product.availableQuantity;

  if (typeof params.remainingQuantity === 'number') {
    batch.remainingQuantity = params.remainingQuantity;
  }
  if (params.expectedExpiryDate) {
    const exp = new Date(params.expectedExpiryDate);
    if (Number.isNaN(exp.getTime())) throw new BadRequestError('Invalid expiry date');
    batch.expectedExpiryDate = exp;
  }
  if (typeof params.costPrice === 'number') batch.costPrice = params.costPrice;
  if (typeof params.sellingPrice === 'number') batch.sellingPrice = params.sellingPrice;
  if (params.notes !== undefined) batch.notes = params.notes;

  batch.status = evaluateBatchStatus(
    batch.remainingQuantity,
    batch.expectedExpiryDate,
    product.lowStockThreshold || vendor.lowStockThreshold,
    vendor.nearExpiryDaysThreshold
  );
  await batch.save();

  const newQty = await syncProductStockFromBatches(product._id);
  if (newQty !== prevQty) {
    await StockAdjustment.create({
      productId: product._id,
      vendorId: product.vendorId,
      batchId: batch._id,
      performedBy: params.actorUserId,
      type: 'MANUAL_CORRECTION',
      quantityDelta: newQty - prevQty,
      previousQuantity: prevQty,
      newQuantity: newQty,
      reason: `Updated batch ${batch.batchNumber}`,
    });
  }

  return batch;
}

export async function recordWastage(params: {
  vendorProfileId: string;
  actorUserId: string;
  productId: string;
  batchId?: string;
  quantity: number;
  reason: string;
  type: 'WASTAGE' | 'EXPIRED_WRITE_OFF';
}) {
  const product = await Product.findById(params.productId);
  if (!product) throw new NotFoundError('Product not found');
  if (product.vendorId.toString() !== params.vendorProfileId) {
    throw new ForbiddenError('You can only record wastage for your own products');
  }

  const vendor = await VendorProfile.findById(params.vendorProfileId).lean();
  if (!vendor) throw new NotFoundError('Vendor profile not found');

  const prevQty = product.availableQuantity;
  let targetBatch: IInventoryBatch | null = null;

  if (params.batchId) {
    targetBatch = await InventoryBatch.findById(params.batchId);
    if (!targetBatch || targetBatch.vendorId.toString() !== params.vendorProfileId) {
      throw new NotFoundError('Inventory batch not found');
    }
    if (targetBatch.remainingQuantity < params.quantity) {
      throw new BadRequestError('Wastage quantity exceeds batch remaining quantity');
    }
    targetBatch.remainingQuantity -= params.quantity;
    targetBatch.status = evaluateBatchStatus(
      targetBatch.remainingQuantity,
      targetBatch.expectedExpiryDate,
      product.lowStockThreshold || vendor.lowStockThreshold,
      vendor.nearExpiryDaysThreshold
    );
    await targetBatch.save();
  } else {
    // Deduct from earliest batches (expired first, then FEFO)
    const batches = await InventoryBatch.find({
      productId: product._id,
      remainingQuantity: { $gt: 0 },
    }).sort({ expectedExpiryDate: 1 });

    let leftToDeduct = params.quantity;
    for (const batch of batches) {
      if (leftToDeduct <= 0) break;
      const take = Math.min(batch.remainingQuantity, leftToDeduct);
      batch.remainingQuantity -= take;
      leftToDeduct -= take;
      batch.status = evaluateBatchStatus(
        batch.remainingQuantity,
        batch.expectedExpiryDate,
        product.lowStockThreshold || vendor.lowStockThreshold,
        vendor.nearExpiryDaysThreshold
      );
      await batch.save();
    }

    if (leftToDeduct > 0 && batches.length > 0) {
      throw new BadRequestError('Wastage quantity exceeds total batch stock');
    }
  }

  const totalBatchStock = await InventoryBatch.countDocuments({ productId: product._id });
  let newQty: number;
  if (totalBatchStock > 0) {
    newQty = await syncProductStockFromBatches(product._id);
  } else {
    if (product.availableQuantity < params.quantity) {
      throw new BadRequestError('Wastage quantity exceeds available stock');
    }
    product.availableQuantity -= params.quantity;
    await product.save();
    newQty = product.availableQuantity;
  }

  const adjustment = await StockAdjustment.create({
    productId: product._id,
    vendorId: product.vendorId,
    batchId: targetBatch?._id,
    performedBy: params.actorUserId,
    type: params.type,
    quantityDelta: -(prevQty - newQty) || -params.quantity,
    previousQuantity: prevQty,
    newQuantity: newQty,
    reason: params.reason,
  });

  return adjustment;
}
