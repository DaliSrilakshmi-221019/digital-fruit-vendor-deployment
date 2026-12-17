import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { VendorInventorySection } from '../pages/vendor/VendorInventorySection';
import { api } from '../services/api';

describe('Dashboard Components', () => {
  it('renders Smart Inventory valuation and rule-based expiry discount recommendations', async () => {
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/inventory') {
        return {
          data: {
            success: true,
            data: {
              thresholds: { lowStockThreshold: 10, nearExpiryDaysThreshold: 3 },
              valuation: {
                totalCostValuation: 12000,
                totalRetailValuation: 18500,
                atRiskValuation: 3400,
                expiredValuation: 360,
                totalAvailableUnits: 120,
              },
              lowStockProducts: [],
              nearExpiryRecommendations: [
                {
                  batchId: 'b1',
                  batchNumber: 'FFO-MNG-105',
                  productId: 'p1',
                  productName: 'Ratnagiri Alphonso Mangoes',
                  unit: 'dozen',
                  remainingQuantity: 18,
                  expectedExpiryDate: new Date(Date.now() + 2 * 86400000).toISOString(),
                  daysRemaining: 2,
                  riskLevel: 'HIGH',
                  recommendedDiscountPercent: 20,
                  recommendedAction: 'Apply 20% clearance discount (2 days shelf-life left)',
                  currentPrice: 680,
                  suggestedPromoPrice: 544,
                  estimatedAtRiskValue: 12240,
                },
              ],
              expiredBatches: [],
              batches: [],
              recentAdjustments: [],
            },
          },
        };
      }
      return { data: { success: true, data: [] } };
    });

    render(
      <ToastProvider>
        <VendorInventorySection isApproved />
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Ratnagiri Alphonso Mangoes')).toBeInTheDocument();
    });
    expect(screen.getByText('₹18500')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /apply 20% off/i })).toBeInTheDocument();
    getSpy.mockRestore();
  });
});
