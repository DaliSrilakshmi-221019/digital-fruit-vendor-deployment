import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getErrorMessage } from '../services/api';
import { CartItem, CartState, Product } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const GUEST_CART_KEY = 'freshflow_guest_cart';
const DELIVERY_FREE_THRESHOLD = 500;
const FLAT_DELIVERY_FEE = 40;

const emptyCart: CartState = {
  items: [],
  subtotal: 0,
  deliveryFee: 0,
  totalAmount: 0,
  freeDeliveryRemaining: DELIVERY_FREE_THRESHOLD,
  itemCount: 0,
};

function computeGuestTotals(items: CartItem[]): CartState {
  let subtotal = 0;
  let itemCount = 0;
  const normalized = items.map((item) => {
    const effectivePrice = Number(
      (item.pricePerUnit * (1 - (item.discountPercent || 0) / 100)).toFixed(2)
    );
    const lineTotal = Number((effectivePrice * item.quantity).toFixed(2));
    subtotal = Number((subtotal + lineTotal).toFixed(2));
    itemCount += item.quantity;
    return { ...item, effectivePrice, lineTotal };
  });

  const deliveryFee =
    normalized.length === 0 ? 0 : subtotal >= DELIVERY_FREE_THRESHOLD ? 0 : FLAT_DELIVERY_FEE;

  return {
    items: normalized,
    subtotal,
    deliveryFee,
    totalAmount: Number((subtotal + deliveryFee).toFixed(2)),
    freeDeliveryRemaining: Math.max(0, Number((DELIVERY_FREE_THRESHOLD - subtotal).toFixed(2))),
    itemCount,
  };
}

interface CartContextValue {
  cart: CartState;
  loading: boolean;
  addToCart: (product: Product, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
  clearLocalCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<CartState>(emptyCart);
  const [loading, setLoading] = useState(false);

  const loadGuestCart = useCallback(() => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      if (!raw) {
        setCart(emptyCart);
        return;
      }
      const parsed = JSON.parse(raw) as CartItem[];
      setCart(computeGuestTotals(parsed));
    } catch {
      setCart(emptyCart);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (!user || user.role !== 'CUSTOMER') {
      loadGuestCart();
      return;
    }
    setLoading(true);
    try {
      // Sync guest cart items if any exist when logging in as customer
      const guestRaw = localStorage.getItem(GUEST_CART_KEY);
      if (guestRaw) {
        const guestItems = JSON.parse(guestRaw) as CartItem[];
        localStorage.removeItem(GUEST_CART_KEY);
        for (const item of guestItems) {
          await api.post('/cart/items', { productId: item.productId, quantity: item.quantity }).catch(() => undefined);
        }
      }

      const res = await api.get<{ success: boolean; data: CartState }>('/cart');
      setCart(res.data.data);
    } catch {
      // keep existing state
    } finally {
      setLoading(false);
    }
  }, [user, loadGuestCart]);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const addToCart = async (product: Product, quantity = 1) => {
    if (user && user.role !== 'CUSTOMER') {
      showToast('Switch to a customer account to place orders', 'info');
      return;
    }

    if (!user) {
      const existingRaw = localStorage.getItem(GUEST_CART_KEY);
      const list: CartItem[] = existingRaw ? JSON.parse(existingRaw) : [];
      const idx = list.findIndex((i) => i.productId === product._id);
      const nextQty = (idx >= 0 ? list[idx].quantity : 0) + quantity;

      if (nextQty > product.availableQuantity) {
        showToast(`Only ${product.availableQuantity} ${product.unit} available`, 'error');
        return;
      }

      const effectivePrice = Number(
        (product.pricePerUnit * (1 - (product.discountPercent || 0) / 100)).toFixed(2)
      );
      const updatedItem: CartItem = {
        productId: product._id,
        name: product.name,
        unit: product.unit,
        pricePerUnit: product.pricePerUnit,
        discountPercent: product.discountPercent || 0,
        effectivePrice,
        quantity: nextQty,
        lineTotal: Number((effectivePrice * nextQty).toFixed(2)),
        availableQuantity: product.availableQuantity,
        isAvailable: product.isAvailable,
        image: product.images?.[0] || '/assets/fruits/apple.jpg',
        vendor: typeof product.vendorId === 'object' ? product.vendorId : undefined,
      };
      if (idx >= 0) list[idx] = updatedItem;
      else list.push(updatedItem);

      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(list));
      setCart(computeGuestTotals(list));
      showToast(`${product.name} added to cart`);
      return;
    }

    try {
      const res = await api.post<{ success: boolean; data: CartState }>('/cart/items', {
        productId: product._id,
        quantity,
      });
      setCart(res.data.data);
      showToast(`${product.name} added to cart`);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not add item to cart'), 'error');
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (!user) {
      const existingRaw = localStorage.getItem(GUEST_CART_KEY);
      let list: CartItem[] = existingRaw ? JSON.parse(existingRaw) : [];
      if (quantity <= 0) {
        list = list.filter((i) => i.productId !== productId);
      } else {
        list = list.map((i) => {
          if (i.productId !== productId) return i;
          if (quantity > i.availableQuantity) {
            showToast(`Maximum ${i.availableQuantity} available`, 'error');
            return i;
          }
          return { ...i, quantity };
        });
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(list));
      setCart(computeGuestTotals(list));
      return;
    }

    try {
      const res = await api.put<{ success: boolean; data: CartState }>(
        `/cart/items/${productId}`,
        { quantity }
      );
      setCart(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update quantity'), 'error');
    }
  };

  const removeFromCart = async (productId: string) => {
    if (!user) {
      const existingRaw = localStorage.getItem(GUEST_CART_KEY);
      const list: CartItem[] = existingRaw ? JSON.parse(existingRaw) : [];
      const next = list.filter((i) => i.productId !== productId);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
      setCart(computeGuestTotals(next));
      showToast('Item removed from cart', 'info');
      return;
    }

    try {
      const res = await api.delete<{ success: boolean; data: CartState }>(
        `/cart/items/${productId}`
      );
      setCart(res.data.data);
      showToast('Item removed from cart', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to remove item'), 'error');
    }
  };

  const clearLocalCart = () => {
    localStorage.removeItem(GUEST_CART_KEY);
    setCart(emptyCart);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        addToCart,
        updateQuantity,
        removeFromCart,
        refreshCart,
        clearLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
