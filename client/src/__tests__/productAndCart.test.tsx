import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ProductCard } from '../components/ProductCard';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import { CartPage } from '../pages/CartPage';
import { Product } from '../types';

const sampleProduct: Product = {
  _id: 'prod-1',
  vendorId: { _id: 'v-1', businessName: 'FreshFruits Orchard', city: 'Visakhapatnam' },
  ownerUserId: 'u-1',
  name: 'Ratnagiri Alphonso Mangoes',
  slug: 'ratnagiri-alphonso',
  description: 'Naturally ripened seasonal mangoes',
  category: 'Seasonal',
  unit: 'dozen',
  pricePerUnit: 500,
  discountPercent: 20,
  availableQuantity: 10,
  lowStockThreshold: 5,
  isAvailable: true,
  isSeasonal: true,
  isFeatured: true,
  images: ['/assets/fruits/mango.svg'],
  rating: 4.9,
  totalSold: 50,
  createdAt: new Date().toISOString(),
};

function renderCartExperience(ui: React.ReactElement) {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>{ui}</CartProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('ProductCard & Shopping Cart', () => {
  it('renders discounted price, adds item to cart, and updates quantity controls', async () => {
    const user = userEvent.setup();
    renderCartExperience(
      <>
        <ProductCard product={sampleProduct} />
        <CartPage />
      </>
    );

    expect(screen.getByText('20% OFF')).toBeInTheDocument();
    expect(screen.getByText('₹400')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add to cart/i }));

    expect(await screen.findByText(/1 in cart/i)).toBeInTheDocument();
    // Subtotal 400 + Delivery 40 = 440
    expect(screen.getByText('₹440')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /increase ratnagiri alphonso mangoes quantity/i }));
    // Subtotal 800 >= 500 -> FREE delivery -> Total 800
    expect(await screen.findByText('FREE')).toBeInTheDocument();
    expect(screen.getAllByText('₹800').length).toBe(3);
  });
});
