import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import { api } from '../services/api';

describe('ProtectedRoute & Role Authorization', () => {
  it('redirects unauthenticated visitors to login', async () => {
    render(
      <MemoryRouter initialEntries={['/vendor']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>Login Page Marker</div>} />
            <Route
              path="/vendor"
              element={
                <ProtectedRoute allowedRoles={['VENDOR']}>
                  <div>Vendor Dashboard Marker</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Login Page Marker')).toBeInTheDocument();
  });

  it('prevents CUSTOMER users from accessing ADMIN routes', async () => {
    localStorage.setItem('freshflow_token', 'cust-token');
    const getSpy = vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        success: true,
        data: { id: 'c1', name: 'Cust', email: 'c@test.com', role: 'CUSTOMER', status: 'ACTIVE' },
      },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route path="/customer" element={<div>Customer Home Marker</div>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <div>Admin Secret Marker</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Customer Home Marker')).toBeInTheDocument();
    });
    expect(screen.queryByText('Admin Secret Marker')).not.toBeInTheDocument();
    getSpy.mockRestore();
  });
});
