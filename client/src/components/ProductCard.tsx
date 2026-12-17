import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Plus, Minus, ShoppingBag, Star } from 'lucide-react';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { FruitImage } from './FruitImage';

interface ProductCardProps {
  product: Product;
  isWishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted = false,
  onToggleWishlist,
}) => {
  const { cart, addToCart, updateQuantity } = useCart();
  const cartItem = cart.items.find((i) => i.productId === product._id);

  const effectivePrice = Number(
    (product.pricePerUnit * (1 - (product.discountPercent || 0) / 100)).toFixed(2)
  );
  const vendor = typeof product.vendorId === 'object' ? product.vendorId : null;
  const isOutOfStock = product.availableQuantity <= 0 || !product.isAvailable;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E7DF] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#F3F4EC]">
        <Link to={`/shop/${product._id}`} className="block h-full w-full">
          <FruitImage
            src={product.images?.[0]}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-[#14532D] shadow-sm">
            {product.category}
          </span>
          {product.discountPercent > 0 && (
            <span className="rounded-full bg-[#087F5B] px-2.5 py-0.5 text-xs font-bold text-[#D9F99D] shadow-sm">
              {product.discountPercent}% OFF
            </span>
          )}
        </div>

        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(product._id)}
            aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#202824] shadow-sm transition hover:scale-105"
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-500'}`}
            />
          </button>
        )}

        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-red-700">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#526058]">
          <span className="flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 text-[#087F5B]" />
            {vendor?.businessName || product.origin || 'Verified Orchard'}
          </span>
          <span className="flex items-center gap-1 font-semibold text-[#202824]">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/shop/${product._id}`}
          className="mt-1.5 line-clamp-1 font-display text-lg font-bold text-[#202824] hover:text-[#087F5B]"
        >
          {product.name}
        </Link>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#526058]">
          {product.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="tabular-nums font-display text-xl font-bold text-[#202824]">
                ₹{effectivePrice}
              </span>
              <span className="text-xs text-[#526058]"> / {product.unit}</span>
              {product.discountPercent > 0 && (
                <span className="ml-2 text-xs text-gray-400 line-through">
                  ₹{product.pricePerUnit}
                </span>
              )}
            </div>
            <span
              className={`text-xs font-medium ${
                product.availableQuantity <= product.lowStockThreshold
                  ? 'text-amber-700'
                  : 'text-[#087F5B]'
              }`}
            >
              {product.availableQuantity} {product.unit} left
            </span>
          </div>

          <div className="mt-3">
            {cartItem ? (
              <div className="flex items-center justify-between rounded-xl border border-[#087F5B]/30 bg-[#E6F4EF] px-2 py-1.5">
                <button
                  type="button"
                  aria-label={`Decrease ${product.name} quantity`}
                  onClick={() => void updateQuantity(product._id, cartItem.quantity - 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#087F5B] shadow-sm hover:bg-[#087F5B] hover:text-white"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-nums text-sm font-bold text-[#14532D]">
                  {cartItem.quantity} in cart
                </span>
                <button
                  type="button"
                  aria-label={`Increase ${product.name} quantity`}
                  onClick={() => void updateQuantity(product._id, cartItem.quantity + 1)}
                  disabled={cartItem.quantity >= product.availableQuantity}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#087F5B] shadow-sm hover:bg-[#087F5B] hover:text-white disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => void addToCart(product, 1)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#066448] disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                <ShoppingBag className="h-4 w-4" />
                {isOutOfStock ? 'Unavailable' : 'Add to Cart'}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
