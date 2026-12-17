import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Info, MapPin, ShieldCheck, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../services/api';
import { Address, Order } from '../types';

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  phone: z.string().trim().min(7, 'Valid phone number is required'),
  street: z.string().trim().min(4, 'Street address is required'),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  pincode: z.string().trim().min(4, 'Pincode is required'),
  paymentMethod: z.enum(['COD', 'SIMULATED_ONLINE']),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrders, setPlacedOrders] = useState<Order[] | null>(null);
  const idempotencyKey = useMemo(
    () => `chk-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    []
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user?.name || '',
      phone: user?.phone || '',
      paymentMethod: 'COD',
    },
  });

  const selectedMethod = watch('paymentMethod');

  useEffect(() => {
    api
      .get<{ success: boolean; data: { addresses: Address[] } }>('/users/profile')
      .then((res) => {
        const list = res.data.data.addresses || [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setValue('fullName', def.fullName);
          setValue('phone', def.phone);
          setValue('street', def.street);
          setValue('city', def.city);
          setValue('state', def.state);
          setValue('pincode', def.pincode);
        }
      })
      .catch(() => undefined);
  }, [setValue]);

  const applySavedAddress = (addr: Address) => {
    setValue('fullName', addr.fullName);
    setValue('phone', addr.phone);
    setValue('street', addr.street);
    setValue('city', addr.city);
    setValue('state', addr.state);
    setValue('pincode', addr.pincode);
  };

  const onSubmit = async (values: CheckoutFormValues) => {
    setSubmitting(true);
    try {
      const res = await api.post<{ success: boolean; data: Order[] }>('/orders', {
        deliveryAddress: {
          fullName: values.fullName,
          phone: values.phone,
          street: values.street,
          city: values.city,
          state: values.state,
          pincode: values.pincode,
        },
        paymentMethod: values.paymentMethod,
        idempotencyKey,
        clearCart: true,
      });
      setPlacedOrders(res.data.data);
      await refreshCart();
      showToast('Order placed successfully!');
    } catch (err) {
      showToast(getErrorMessage(err, 'Checkout failed'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrders) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <div className="rounded-3xl border border-[#087F5B]/25 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F4EF] text-[#087F5B]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-[#202824]">
            Order Confirmed!
          </h1>
          <p className="mt-2 text-sm text-[#526058]">
            Your order has been persisted and routed to the vendor for fresh crate packing.
          </p>

          <div className="mt-6 space-y-3 text-left">
            {placedOrders.map((order) => (
              <div
                key={order._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-4"
              >
                <div>
                  <p className="font-display font-bold text-[#202824]">{order.orderNumber}</p>
                  <p className="text-xs text-[#526058]">
                    {order.items.length} item(s) • Payment: {order.paymentMethod.replace('_', ' ')}
                  </p>
                </div>
                <p className="tabular-nums font-display text-lg font-bold text-[#087F5B]">
                  ₹{order.totalAmount}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/customer/orders"
              className="rounded-xl bg-[#087F5B] px-6 py-3 text-sm font-semibold text-white hover:bg-[#066448]"
            >
              Track My Orders
            </Link>
            <Link
              to="/shop"
              className="rounded-xl border border-[#D8DDD3] px-6 py-3 text-sm font-semibold text-[#202824] hover:bg-[#FAFAF5]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center">
        <h2 className="font-display text-2xl font-bold">Your cart is empty</h2>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-4 rounded-xl bg-[#087F5B] px-6 py-2.5 text-sm font-semibold text-white"
        >
          Go to Shop
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-[#202824]">Secure Checkout</h1>
      <p className="mt-1 text-sm text-[#526058]">
        Confirm your delivery details and preferred demonstration payment method.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {savedAddresses.length > 0 && (
            <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#202824]">
                <MapPin className="h-4 w-4 text-[#087F5B]" />
                <span>Saved Addresses</span>
              </h2>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="rounded-xl border border-[#E4E7DF] bg-[#FAFAF5] p-3 text-left text-xs transition hover:border-[#087F5B]"
                  >
                    <span className="font-bold text-[#087F5B]">{addr.label}</span>
                    <p className="mt-1 font-semibold text-[#202824]">{addr.fullName}</p>
                    <p className="text-[#526058]">
                      {addr.street}, {addr.city} - {addr.pincode}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#E4E7DF] bg-white p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#202824]">
              <Truck className="h-5 w-5 text-[#087F5B]" />
              <span>Delivery Address</span>
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-[#202824]">Recipient Full Name</label>
                <input
                  {...register('fullName')}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#202824]">Phone Number</label>
                <input
                  {...register('phone')}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-[#202824]">Street Address</label>
                <input
                  {...register('street')}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
                />
                {errors.street && (
                  <p className="mt-1 text-xs text-red-600">{errors.street.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#202824]">City</label>
                <input
                  {...register('city')}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
                />
                {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city.message}</p>}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#202824]">State</label>
                <input
                  {...register('state')}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
                />
                {errors.state && (
                  <p className="mt-1 text-xs text-red-600">{errors.state.message}</p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-[#202824]">Pincode</label>
                <input
                  {...register('pincode')}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3.5 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
                />
                {errors.pincode && (
                  <p className="mt-1 text-xs text-red-600">{errors.pincode.message}</p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E4E7DF] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#202824]">Payment Method</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label
                className={`cursor-pointer rounded-xl border p-4 transition ${
                  selectedMethod === 'COD'
                    ? 'border-[#087F5B] bg-[#E6F4EF]/50'
                    : 'border-[#E4E7DF]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input type="radio" value="COD" {...register('paymentMethod')} />
                  <span className="font-semibold text-[#202824]">Cash on Delivery</span>
                </div>
                <p className="mt-1 text-xs text-[#526058]">Pay when your fresh produce arrives.</p>
              </label>

              <label
                className={`cursor-pointer rounded-xl border p-4 transition ${
                  selectedMethod === 'SIMULATED_ONLINE'
                    ? 'border-[#087F5B] bg-[#E6F4EF]/50'
                    : 'border-[#E4E7DF]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input type="radio" value="SIMULATED_ONLINE" {...register('paymentMethod')} />
                  <span className="font-semibold text-[#202824]">Simulated Online Payment</span>
                </div>
                <p className="mt-1 text-xs text-[#526058]">
                  Instant demo authorization (no real card or charge).
                </p>
              </label>
            </div>

            {selectedMethod === 'SIMULATED_ONLINE' && (
              <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  <strong>Demonstration Notice:</strong> Simulated Online Payment records a mock
                  transaction reference for testing refunds and order analytics. Do not enter real
                  card details.
                </span>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-[#E4E7DF] bg-white p-6 shadow-sm">
            <h2 className="font-display text-lg font-bold text-[#202824]">Order Summary</h2>
            <div className="mt-4 max-h-64 space-y-3 overflow-y-auto border-b border-[#E4E7DF] pb-4">
              {cart.items.map((item) => (
                <div key={item.productId} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-[#202824]">{item.name}</p>
                    <p className="text-xs text-[#526058]">
                      {item.quantity} × ₹{item.effectivePrice} / {item.unit}
                    </p>
                  </div>
                  <span className="tabular-nums font-bold text-[#202824]">₹{item.lineTotal}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 text-sm">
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
              <div className="flex justify-between border-t border-[#E4E7DF] pt-3">
                <span className="font-display text-base font-bold text-[#202824]">Total Amount</span>
                <span className="tabular-nums font-display text-2xl font-extrabold text-[#087F5B]">
                  ₹{cart.totalAmount}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F5B] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#066448] disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{submitting ? 'Placing Order...' : 'Place Verified Order'}</span>
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
};
