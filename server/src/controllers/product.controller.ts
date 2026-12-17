import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Product, StockAdjustment, VendorProfile } from '../models';
import { recordAuditLog } from '../services/audit.service';
import { ForbiddenError, NotFoundError } from '../utils/errors';

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') +
    '-' +
    Math.random().toString(36).substring(2, 6)
  );
}

export async function listProducts(req: Request, res: Response): Promise<void> {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    inStock,
    seasonal,
    featured,
    vendorId,
    sort = 'newest',
    page = '1',
    limit = '12',
    includeUnavailable,
  } = req.query as Record<string, string | undefined>;

  const filter: Record<string, unknown> = {};

  if (includeUnavailable !== 'true') {
    filter.isAvailable = true;
  }
  if (category && category !== 'ALL') {
    filter.category = category;
  }
  if (vendorId) {
    filter.vendorId = vendorId;
  }
  if (seasonal === 'true') {
    filter.isSeasonal = true;
  }
  if (featured === 'true') {
    filter.isFeatured = true;
  }
  if (inStock === 'true') {
    filter.availableQuantity = { $gt: 0 };
  }
  if (minPrice || maxPrice) {
    const priceFilter: Record<string, number> = {};
    if (minPrice && !Number.isNaN(Number(minPrice))) priceFilter.$gte = Number(minPrice);
    if (maxPrice && !Number.isNaN(Number(maxPrice))) priceFilter.$lte = Number(maxPrice);
    filter.pricePerUnit = priceFilter;
  }
  if (search && search.trim()) {
    const safeRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: safeRegex }, { description: safeRegex }, { category: safeRegex }, { origin: safeRegex }];
  }

  // Only show products from approved vendors on public listing
  if (!vendorId) {
    const approvedVendors = await VendorProfile.find({ approvalStatus: 'APPROVED' })
      .select('_id')
      .lean();
    filter.vendorId = { $in: approvedVendors.map((v) => v._id) };
  }

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    newest: { createdAt: -1 },
    price_asc: { pricePerUnit: 1 },
    price_desc: { pricePerUnit: -1 },
    popular: { totalSold: -1 },
    rating: { rating: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('vendorId', 'businessName city state rating approvalStatus')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
}

export async function listVendorProducts(req: AuthenticatedRequest, res: Response): Promise<void> {
  const products = await Product.find({ vendorId: req.user!.vendorProfileId })
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({ success: true, data: products });
}

export async function getProductById(req: Request, res: Response): Promise<void> {
  const product = await Product.findById(req.params.id)
    .populate('vendorId', 'businessName ownerName city state rating description')
    .lean();
  if (!product) {
    throw new NotFoundError('Product not found');
  }
  res.status(200).json({ success: true, data: product });
}

export async function createProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const vendorProfileId = req.user!.vendorProfileId!;
  const body = req.body;

  const product = await Product.create({
    vendorId: vendorProfileId,
    ownerUserId: req.user!.id,
    name: body.name,
    slug: slugify(body.name),
    description: body.description,
    category: body.category,
    unit: body.unit,
    pricePerUnit: body.pricePerUnit,
    discountPercent: body.discountPercent || 0,
    availableQuantity: body.availableQuantity,
    lowStockThreshold: body.lowStockThreshold || 10,
    isAvailable: body.isAvailable ?? true,
    isSeasonal: body.isSeasonal ?? false,
    isFeatured: body.isFeatured ?? false,
    origin: body.origin,
    images: body.images?.length ? body.images : ['/assets/fruits/apple.jpg'],
  });

  if (product.availableQuantity > 0) {
    await StockAdjustment.create({
      productId: product._id,
      vendorId: product.vendorId,
      performedBy: req.user!.id,
      type: 'RESTOCK',
      quantityDelta: product.availableQuantity,
      previousQuantity: 0,
      newQuantity: product.availableQuantity,
      reason: 'Initial product listing stock',
    });
  }

  await recordAuditLog({
    actorId: req.user!.id,
    actorRole: req.user!.role,
    action: 'PRODUCT_CREATED',
    targetType: 'Product',
    targetId: product._id.toString(),
    details: { name: product.name },
  });

  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: product,
  });
}

export async function updateProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  if (req.user!.role !== 'ADMIN' && product.vendorId.toString() !== req.user!.vendorProfileId) {
    throw new ForbiddenError('You can only modify your own products');
  }

  const prevQty = product.availableQuantity;
  const allowedFields = [
    'name',
    'description',
    'category',
    'unit',
    'pricePerUnit',
    'discountPercent',
    'availableQuantity',
    'lowStockThreshold',
    'isAvailable',
    'isSeasonal',
    'isFeatured',
    'origin',
    'images',
  ] as const;

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      (product as unknown as Record<string, unknown>)[field] = req.body[field];
    }
  }

  await product.save();

  if (product.availableQuantity !== prevQty) {
    await StockAdjustment.create({
      productId: product._id,
      vendorId: product.vendorId,
      performedBy: req.user!.id,
      type: 'MANUAL_CORRECTION',
      quantityDelta: product.availableQuantity - prevQty,
      previousQuantity: prevQty,
      newQuantity: product.availableQuantity,
      reason: 'Updated product stock via product editor',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: product,
  });
}

export async function deleteProduct(req: AuthenticatedRequest, res: Response): Promise<void> {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  if (req.user!.role !== 'ADMIN' && product.vendorId.toString() !== req.user!.vendorProfileId) {
    throw new ForbiddenError('You can only delete your own products');
  }

  await product.deleteOne();

  await recordAuditLog({
    actorId: req.user!.id,
    actorRole: req.user!.role,
    action: 'PRODUCT_DELETED',
    targetType: 'Product',
    targetId: product._id.toString(),
    details: { name: product.name },
  });

  res.status(200).json({
    success: true,
    message: 'Product deleted successfully',
  });
}

export async function uploadProductImageHandler(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'No image file provided' });
    return;
  }
  const imageUrl = `/uploads/${req.file.filename}`;
  res.status(201).json({
    success: true,
    message: 'Image uploaded successfully',
    data: { imageUrl },
  });
}
