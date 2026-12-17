import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { Cart, Product } from '../models';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors';

const DELIVERY_FREE_THRESHOLD = 500;
const FLAT_DELIVERY_FEE = 40;

async function buildCartResponse(userId: string) {
  const cart = await Cart.findOne({ userId }).populate({
    path: 'items.productId',
    populate: { path: 'vendorId', select: 'businessName city' },
  });

  if (!cart) {
    return {
      items: [],
      subtotal: 0,
      deliveryFee: 0,
      totalAmount: 0,
      freeDeliveryRemaining: DELIVERY_FREE_THRESHOLD,
      itemCount: 0,
    };
  }

  // Filter out deleted products cleanly
  const validItems = cart.items.filter((i) => i.productId != null);
  let subtotal = 0;
  let itemCount = 0;

  const formattedItems = validItems.map((entry) => {
    const product = entry.productId as unknown as {
      _id: string;
      name: string;
      unit: string;
      pricePerUnit: number;
      discountPercent: number;
      availableQuantity: number;
      isAvailable: boolean;
      images: string[];
      vendorId: { _id: string; businessName: string; city: string };
    };
    const effectivePrice = Number(
      (product.pricePerUnit * (1 - (product.discountPercent || 0) / 100)).toFixed(2)
    );
    const lineTotal = Number((effectivePrice * entry.quantity).toFixed(2));
    subtotal = Number((subtotal + lineTotal).toFixed(2));
    itemCount += entry.quantity;

    return {
      productId: product._id.toString(),
      name: product.name,
      unit: product.unit,
      pricePerUnit: product.pricePerUnit,
      discountPercent: product.discountPercent || 0,
      effectivePrice,
      quantity: entry.quantity,
      lineTotal,
      availableQuantity: product.availableQuantity,
      isAvailable: product.isAvailable,
      image: product.images?.[0] || '/assets/fruits/apple.jpg',
      vendor: product.vendorId,
    };
  });

  const deliveryFee =
    formattedItems.length === 0 ? 0 : subtotal >= DELIVERY_FREE_THRESHOLD ? 0 : FLAT_DELIVERY_FEE;
  const totalAmount = Number((subtotal + deliveryFee).toFixed(2));
  const freeDeliveryRemaining = Math.max(0, Number((DELIVERY_FREE_THRESHOLD - subtotal).toFixed(2)));

  return {
    items: formattedItems,
    subtotal,
    deliveryFee,
    totalAmount,
    freeDeliveryRemaining,
    itemCount,
  };
}

export async function getCart(req: AuthenticatedRequest, res: Response): Promise<void> {
  const data = await buildCartResponse(req.user!.id);
  res.status(200).json({ success: true, data });
}

export async function addCartItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { productId, quantity } = req.body as { productId: string; quantity: number };

  const product = await Product.findById(productId);
  if (!product) throw new NotFoundError('Product not found');
  if (!product.isAvailable) throw new BadRequestError(`${product.name} is currently unavailable`);

  let cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart) {
    cart = await Cart.create({ userId: req.user!.id, items: [] });
  }

  const existingItem = cart.items.find((i) => i.productId.toString() === productId);
  const targetQty = (existingItem?.quantity || 0) + quantity;

  if (targetQty > product.availableQuantity) {
    throw new ConflictError(
      `Only ${product.availableQuantity} ${product.unit} of ${product.name} available in stock`
    );
  }

  if (existingItem) {
    existingItem.quantity = targetQty;
  } else {
    cart.items.push({ productId: product._id, quantity, addedAt: new Date() });
  }
  await cart.save();

  const data = await buildCartResponse(req.user!.id);
  res.status(200).json({ success: true, message: 'Cart updated', data });
}

export async function updateCartItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { productId } = req.params;
  const { quantity } = req.body as { quantity: number };

  const cart = await Cart.findOne({ userId: req.user!.id });
  if (!cart) throw new NotFoundError('Cart not found');

  if (quantity === 0) {
    cart.items = cart.items.filter((i) => i.productId.toString() !== productId);
    await cart.save();
    const data = await buildCartResponse(req.user!.id);
    res.status(200).json({ success: true, message: 'Item removed from cart', data });
    return;
  }

  const product = await Product.findById(productId);
  if (!product) throw new NotFoundError('Product not found');
  if (quantity > product.availableQuantity) {
    throw new ConflictError(
      `Only ${product.availableQuantity} ${product.unit} of ${product.name} available in stock`
    );
  }

  const item = cart.items.find((i) => i.productId.toString() === productId);
  if (!item) {
    cart.items.push({ productId: product._id, quantity, addedAt: new Date() });
  } else {
    item.quantity = quantity;
  }
  await cart.save();

  const data = await buildCartResponse(req.user!.id);
  res.status(200).json({ success: true, message: 'Cart quantity updated', data });
}

export async function removeCartItem(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { productId } = req.params;
  const cart = await Cart.findOne({ userId: req.user!.id });
  if (cart) {
    cart.items = cart.items.filter((i) => i.productId.toString() !== productId);
    await cart.save();
  }
  const data = await buildCartResponse(req.user!.id);
  res.status(200).json({ success: true, message: 'Item removed from cart', data });
}
