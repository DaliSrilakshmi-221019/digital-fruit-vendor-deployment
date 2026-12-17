import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { FruitImage } from '../components/FruitImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export const CartPage: React.FC = () => {
  const { cart, updateQuantity, removeFromCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleCheckoutClick = () => {
    if (!user) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <EmptyState
          icon={<ShoppingCart className="h-6 w-6" />}
          title="Your FreshFlow cart is empty"
          description="Explore crisp orchard apples, seasonal Alphonso mangoes, and fresh local produce to get started."
          action={
            <Link
              to="/shop"
              className="rounded-xl bg-[#087F5B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#066448]"
            >
              Browse Marketplace
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-[#202824]">Shopping Cart</h1>
      <p className="mt-1 text-sm text-[#526058]">
        {cart.itemCount} item{cart.itemCount === 1 ? '' : 's'} reserved for checkout
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {cart.items.map((item) => (
            <div
              key={item.productId}
              className="flex flex-col gap-4 rounded-2xl border border-[#E4E7DF] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                <Link
                  to={`/shop/${item.productId}`}
                  className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F3F4EC]"
                >
                  <FruitImage
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div>
                  <Link
                    to={`/shop/${item.productId}`}
                    className="font-display text-lg font-bold text-[#202824] hover:text-[#087F5B]"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs text-[#526058]">
                    {item.vendor?.businessName || 'Verified Vendor'} • ₹{item.effectivePrice} /{' '}
                    {item.unit}
                  </p>
                  <p className="mt-1 text-xs text-[#087F5B]">
                    {item.availableQuantity} {item.unit} in stock
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <div className="flex items-center rounded-xl border border-[#D8DDD3] bg-[#FAFAF5] p-1">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.name}`}
                    onClick={() => void updateQuantity(item.productId, item.quantity - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="tabular-nums w-10 text-center text-sm font-bold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.name}`}
                    disabled={item.quantity >= item.availableQuantity}
                    onClick={() => void updateQuantity(item.productId, item.quantity + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="w-24 text-right">
                  <p className="tabular-nums font-display text-lg font-bold text-[#202824]">
                    ₹{item.lineTotal}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void removeFromCart(item.productId)}
                  aria-label={`Remove ${item.name}`}
                  className="rounded-xl p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-[#E4E7DF] bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-bold text-[#202824]">Order Summary</h2>

            <div className="mt-5 space-y-3 border-b border-[#E4E7DF] pb-4 text-sm">
              <div className="flex justify-between text-[#526058]">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold text-[#202824]">₹{cart.subtotal}</span>
              </div>
              <div className="flex justify-between text-[#526058]">
                <span>Delivery Fee</span>
                <span className="tabular-nums font-semibold text-[#202824]">
                  {cart.deliveryFee === 0 ? 'FREE' : `₹${cart.deliveryFee}`}
                </span>
              </div>
              {cart.freeDeliveryRemaining > 0 && (
                <p className="rounded-xl bg-[#E6F4EF] px-3 py-2 text-xs font-medium text-[#087F5B]">
                  Add ₹{cart.freeDeliveryRemaining} more for free doorstep delivery!
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-[#202824]">Total</span>
              <span className="tabular-nums font-display text-2xl font-extrabold text-[#087F5B]">
                ₹{cart.totalAmount}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckoutClick}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#066448]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="mt-3 text-center text-xs text-[#526058]">
              Final prices and stock are verified on the server upon submission.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
