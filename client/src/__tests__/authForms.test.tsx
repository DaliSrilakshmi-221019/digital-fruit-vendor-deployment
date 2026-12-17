import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { api } from '../services/api';

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>{ui}</CartProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Authentication Forms', () => {
  it('validates empty login fields and fills demo customer credentials', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, ['/login']);

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^customer$/i }));
    expect(screen.getByLabelText(/email address/i)).toHaveValue('customer@freshflow.demo');
  });

  it('toggles vendor fields on registration and validates password strength', async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(api, 'post');
    renderWithProviders(<RegisterPage />, ['/register']);

    await user.click(screen.getByRole('button', { name: /fruit vendor/i }));
    expect(screen.getByText(/vendor store details/i)).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Srinivasrao M.'), 'Test Vendor');
    await user.type(screen.getByPlaceholderText('name@example.com'), 'v@test.com');
    await user.type(screen.getByPlaceholderText('+91 98765 43210'), '9876543210');
    await user.type(screen.getByPlaceholderText(/min 8 chars/i), 'weak');
    await user.type(screen.getByPlaceholderText(/repeat password/i), 'weak');
    await user.click(screen.getByRole('button', { name: /submit vendor application/i }));

    expect(await screen.findByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();
    postSpy.mockRestore();
  });

  it('submits login form when valid credentials are entered', async () => {
    const user = userEvent.setup();
    const postSpy = vi.spyOn(api, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          token: 'fake-jwt',
          user: { id: '1', name: 'Ananya', email: 'c@test.com', role: 'CUSTOMER', status: 'ACTIVE' },
        },
      },
    });

    renderWithProviders(<LoginPage />, ['/login']);
    await user.type(screen.getByLabelText(/email address/i), 'c@test.com');
    await user.type(screen.getByLabelText(/password/i), 'FreshFlow@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/login', {
        email: 'c@test.com',
        password: 'FreshFlow@123',
      });
    });
    postSpy.mockRestore();
  });
});
