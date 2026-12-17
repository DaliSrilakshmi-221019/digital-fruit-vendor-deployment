import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Minus, Plus, ShieldCheck, ShoppingBag, Star } from 'lucide-react';
import { FruitImage } from '../components/FruitImage';
import { useCart } from '../context/CartContext';
import { api, getErrorMessage } from '../services/api';
import { Product } from '../types';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<{ success: boolean; data: Product }>(`/products/${id}`)
      .then((res) => setProduct(res.data.data))
      .catch((err) => setError(getErrorMessage(err, 'Product could not be loaded')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl bg-gray-200" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="font-display text-2xl font-bold text-[#202824]">
          {error || 'Product not found'}
        </h2>
        <Link to="/shop" className="mt-4 inline-block text-sm font-semibold text-[#087F5B] hover:underline">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const effectivePrice = Number(
    (product.pricePerUnit * (1 - (product.discountPercent || 0) / 100)).toFixed(2)
  );
  const vendor = typeof product.vendorId === 'object' ? product.vendorId : null;
  const outOfStock = !product.isAvailable || product.availableQuantity <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/shop"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#526058] hover:text-[#087F5B]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Marketplace</span>
      </Link>

      <div className="mt-6 grid gap-10 rounded-3xl border border-[#E4E7DF] bg-white p-6 shadow-sm lg:grid-cols-12 lg:p-10">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl bg-[#F3F4EC]">
            <FruitImage
              src={product.images?.[0]}
              alt={product.name}
              className="h-[360px] w-full object-cover sm:h-[420px]"
            />
          </div>
        </div>

        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#E6F4EF] px-3 py-1 text-xs font-bold text-[#087F5B]">
                {product.category}
              </span>
              {product.isSeasonal && (
                <span className="rounded-full bg-[#D9F99D] px-3 py-1 text-xs font-bold text-[#14532D]">
                  Seasonal Harvest
                </span>
              )}
              {product.discountPercent > 0 && (
                <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-800">
                  {product.discountPercent}% Fresh Clearance Discount
                </span>
              )}
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold text-[#202824] sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-[#526058]">
              <span className="flex items-center gap-1 font-semibold text-[#202824]">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {product.rating.toFixed(1)}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4 text-[#087F5B]" />
                {product.origin || vendor?.city || 'Local Orchard'}
              </span>
            </div>

            <div className="mt-6 flex items-baseline gap-3">
              <span className="tabular-nums font-display text-4xl font-extrabold text-[#087F5B]">
                ₹{effectivePrice}
              </span>
              <span className="text-sm font-medium text-[#526058]">per {product.unit}</span>
              {product.discountPercent > 0 && (
                <span className="text-lg text-gray-400 line-through">₹{product.pricePerUnit}</span>
              )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#526058]">{product.description}</p>

            {vendor && (
              <div className="mt-6 rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                  Sold & Packed By
                </p>
                <p className="mt-1 font-display text-base font-bold text-[#202824]">
                  {vendor.businessName}
                </p>
                <p className="text-xs text-[#526058]">
                  {vendor.city}
                  {vendor.state ? `, ${vendor.state}` : ''}
                </p>
              </div>
            )}
          </div>

          <div className="mt-8 border-t border-[#E4E7DF] pt-6">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[#202824]">Stock Availability</span>
              <span className={outOfStock ? 'font-bold text-red-600' : 'font-bold text-[#087F5B]'}>
                {outOfStock ? 'Out of stock' : `${product.availableQuantity} ${product.unit} available`}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-xl border border-[#D8DDD3] bg-[#FAFAF5] p-1">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="tabular-nums w-12 text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(product.availableQuantity || 1, q + 1))}
                  disabled={quantity >= product.availableQuantity}
                  className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => void addToCart(product, quantity)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#066448] disabled:bg-gray-300"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                disabled={outOfStock}
                onClick={async () => {
                  await addToCart(product, quantity);
                  navigate('/checkout');
                }}
                className="rounded-xl border border-[#087F5B] px-5 py-3 text-sm font-semibold text-[#087F5B] transition hover:bg-[#E6F4EF] disabled:opacity-40"
              >
                Buy Now
              </button>
            </div>

            <p className="mt-4 flex items-center gap-2 text-xs text-[#526058]">
              <ShieldCheck className="h-4 w-4 text-[#087F5B]" />
              <span>FEFO batch-verified produce. Free delivery on orders ₹500+.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
