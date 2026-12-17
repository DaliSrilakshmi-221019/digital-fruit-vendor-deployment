import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Check, Plus, Trash } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import {
  ExpiryRecommendation,
  InventoryBatch,
  Product,
  StockAdjustment,
} from '../../types';

interface InventoryOverviewResponse {
  thresholds: {
    lowStockThreshold: number;
    nearExpiryDaysThreshold: number;
  };
  valuation: {
    totalCostValuation: number;
    totalRetailValuation: number;
    atRiskValuation: number;
    expiredValuation: number;
    totalAvailableUnits: number;
  };
  lowStockProducts: Product[];
  nearExpiryRecommendations: ExpiryRecommendation[];
  expiredBatches: ExpiryRecommendation[];
  batches: InventoryBatch[];
  recentAdjustments: StockAdjustment[];
}

export const VendorInventorySection: React.FC<{ isApproved: boolean }> = ({ isApproved }) => {
  const { showToast } = useToast();
  const [data, setData] = useState<InventoryOverviewResponse | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [batchModal, setBatchModal] = useState(false);
  const [wastageModal, setWastageModal] = useState(false);

  const [batchForm, setBatchForm] = useState({
    productId: '',
    batchNumber: '',
    quantityReceived: 30,
    procurementDate: new Date().toISOString().slice(0, 10),
    expectedExpiryDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    costPrice: 50,
    sellingPrice: 80,
    notes: '',
  });

  const [wastageForm, setWastageForm] = useState({
    productId: '',
    batchId: '',
    quantity: 1,
    reason: 'Over-ripe or bruised produce',
    type: 'WASTAGE' as 'WASTAGE' | 'EXPIRED_WRITE_OFF',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, prodRes] = await Promise.all([
        api.get<{ success: boolean; data: InventoryOverviewResponse }>('/inventory'),
        api.get<{ success: boolean; data: Product[] }>('/products/vendor/mine'),
      ]);
      setData(invRes.data.data);
      setProducts(prodRes.data.data);
      if (prodRes.data.data.length > 0 && !batchForm.productId) {
        const first = prodRes.data.data[0];
        setBatchForm((b) => ({
          ...b,
          productId: first._id,
          sellingPrice: first.pricePerUnit,
          costPrice: Math.round(first.pricePerUnit * 0.65),
        }));
        setWastageForm((w) => ({ ...w, productId: first._id }));
      }
    } catch {
      // handled gracefully when pending approval
    } finally {
      setLoading(false);
    }
  }, [batchForm.productId]);

  useEffect(() => {
    if (isApproved) void loadAll();
    else setLoading(false);
  }, [isApproved, loadAll]);

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/batches', batchForm);
      showToast('Procurement batch added & stock synchronized');
      setBatchModal(false);
      await loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add batch'), 'error');
    }
  };

  const handleRecordWastage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/wastage', {
        ...wastageForm,
        batchId: wastageForm.batchId || undefined,
      });
      showToast('Wastage recorded in stock audit log');
      setWastageModal(false);
      await loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to record wastage'), 'error');
    }
  };

  const applyPromoDiscount = async (productId: string, discountPercent: number) => {
    try {
      await api.post('/inventory/apply-discount', { productId, discountPercent });
      showToast(`Applied ${discountPercent}% clearance discount!`);
      await loadAll();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not apply discount'), 'error');
    }
  };

  if (!isApproved) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Smart Inventory Management becomes active once an administrator approves your vendor store.
      </div>
    );
  }

  if (loading && !data) {
    return <p className="text-sm text-[#526058]">Loading inventory intelligence...</p>;
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#202824]">
            Smart Inventory & Shelf-Life Intelligence
          </h2>
          <p className="text-xs text-[#526058]">
            Batch-level procurement tracking, valuation, wastage logging, and rule-based clearance
            pricing (Low-stock ≤ {data.thresholds.lowStockThreshold}, Near-expiry ≤{' '}
            {data.thresholds.nearExpiryDaysThreshold} days).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setWastageModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
          >
            <Trash className="h-4 w-4" />
            <span>Record Wastage</span>
          </button>
          <button
            type="button"
            onClick={() => setBatchModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#066448]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Procurement Batch</span>
          </button>
        </div>
      </div>

      {/* Valuation Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-4">
          <p className="text-xs font-semibold text-[#526058]">Inventory Cost Value</p>
          <p className="tabular-nums mt-2 font-display text-2xl font-extrabold text-[#202824]">
            ₹{data.valuation.totalCostValuation}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-4">
          <p className="text-xs font-semibold text-[#526058]">Retail Value (Active)</p>
          <p className="tabular-nums mt-2 font-display text-2xl font-extrabold text-[#087F5B]">
            ₹{data.valuation.totalRetailValuation}
          </p>
        </div>
        <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4">
          <p className="text-xs font-semibold text-orange-800">At-Risk Near-Expiry Value</p>
          <p className="tabular-nums mt-2 font-display text-2xl font-extrabold text-orange-700">
            ₹{data.valuation.atRiskValuation}
          </p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/50 p-4">
          <p className="text-xs font-semibold text-red-800">Expired Stock (Cost Loss)</p>
          <p className="tabular-nums mt-2 font-display text-2xl font-extrabold text-red-700">
            ₹{data.valuation.expiredValuation}
          </p>
        </div>
      </div>

      {/* Rule-Based Discount Recommendations */}
      <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-600" />
          <h3 className="font-display text-lg font-bold text-[#202824]">
            Near-Expiry & Rule-Based Clearance Recommendations
          </h3>
        </div>
        <p className="mt-1 text-xs text-[#526058]">
          Deterministic shelf-life rules calculate risk level and suggested promotional markdowns
          based on remaining days to expiry.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E4E7DF] bg-[#FAFAF5] text-[#526058]">
              <tr>
                <th className="px-3 py-2.5">Product / Batch</th>
                <th className="px-3 py-2.5">Remaining Qty</th>
                <th className="px-3 py-2.5">Expiry Date</th>
                <th className="px-3 py-2.5">Risk Level</th>
                <th className="px-3 py-2.5">Recommended Action</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7DF]">
              {[...data.expiredBatches, ...data.nearExpiryRecommendations].length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-[#526058]">
                    All active batches have healthy shelf life.
                  </td>
                </tr>
              ) : (
                [...data.expiredBatches, ...data.nearExpiryRecommendations].map((rec) => (
                  <tr key={rec.batchId}>
                    <td className="px-3 py-3">
                      <p className="font-bold text-[#202824]">{rec.productName}</p>
                      <p className="text-[11px] text-[#526058]">Batch {rec.batchNumber}</p>
                    </td>
                    <td className="tabular-nums px-3 py-3 font-semibold">
                      {rec.remainingQuantity} {rec.unit}
                    </td>
                    <td className="px-3 py-3">
                      {new Date(rec.expectedExpiryDate).toLocaleDateString()} (
                      {rec.daysRemaining <= 0 ? 'Expired' : `${rec.daysRemaining}d left`})
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={rec.riskLevel} />
                    </td>
                    <td className="px-3 py-3 text-[#202824]">
                      {rec.recommendedAction}
                      {rec.recommendedDiscountPercent > 0 && (
                        <span className="block text-[11px] text-[#087F5B]">
                          Suggested promo price: ₹{rec.suggestedPromoPrice} (from ₹{rec.currentPrice})
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {rec.recommendedDiscountPercent > 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            void applyPromoDiscount(rec.productId, rec.recommendedDiscountPercent)
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-[#087F5B] px-3 py-1.5 font-semibold text-white hover:bg-[#066448]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Apply {rec.recommendedDiscountPercent}% Off</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setWastageForm({
                              productId: rec.productId,
                              batchId: rec.batchId,
                              quantity: rec.remainingQuantity,
                              reason: `Expired batch ${rec.batchNumber} write-off`,
                              type: 'EXPIRED_WRITE_OFF',
                            });
                            setWastageModal(true);
                          }}
                          className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
                        >
                          Write Off
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Low Stock Products */}
      {data.lowStockProducts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
          <h3 className="font-display text-base font-bold text-amber-900">
            Low-Stock Restock Alerts ({data.lowStockProducts.length})
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.lowStockProducts.map((p) => (
              <div
                key={p._id}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-white p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#202824]">{p.name}</p>
                  <p className="text-[#526058]">Threshold: {p.lowStockThreshold} {p.unit}</p>
                </div>
                <span className="tabular-nums rounded-full bg-amber-100 px-2.5 py-1 font-bold text-amber-900">
                  {p.availableQuantity} {p.unit}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Batch Registry & Stock Movement History */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm lg:col-span-7">
          <h3 className="font-display text-base font-bold text-[#202824]">
            Batch-Wise Inventory Ledger
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E7DF] text-[#526058]">
                <tr>
                  <th className="py-2">Batch #</th>
                  <th className="py-2">Product</th>
                  <th className="py-2">Remaining</th>
                  <th className="py-2">Expiry</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7DF]">
                {data.batches.map((b) => {
                  const prod = typeof b.productId === 'object' ? b.productId : null;
                  return (
                    <tr key={b._id}>
                      <td className="py-2.5 font-semibold">{b.batchNumber}</td>
                      <td className="py-2.5">{prod?.name || 'Fruit'}</td>
                      <td className="tabular-nums py-2.5">
                        {b.remainingQuantity}/{b.quantityReceived} {prod?.unit || ''}
                      </td>
                      <td className="py-2.5">
                        {new Date(b.expectedExpiryDate).toLocaleDateString()}
                      </td>
                      <td className="py-2.5">
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm lg:col-span-5">
          <h3 className="font-display text-base font-bold text-[#202824]">
            Stock Movement History
          </h3>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
            {data.recentAdjustments.map((adj) => {
              const prodName = typeof adj.productId === 'object' ? adj.productId.name : 'Product';
              return (
                <div
                  key={adj._id}
                  className="rounded-xl border border-[#E4E7DF] bg-[#FAFAF5] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#202824]">{prodName}</span>
                    <span
                      className={`tabular-nums font-bold ${
                        adj.quantityDelta >= 0 ? 'text-[#087F5B]' : 'text-red-600'
                      }`}
                    >
                      {adj.quantityDelta >= 0 ? `+${adj.quantityDelta}` : adj.quantityDelta}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#526058]">
                    {adj.type.replace(/_/g, ' ')} • {adj.reason}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Batch Modal */}
      {batchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleAddBatch}
            className="w-full max-w-lg rounded-2xl border border-[#E4E7DF] bg-white p-6 shadow-xl"
          >
            <h3 className="font-display text-lg font-bold text-[#202824]">
              Add Inventory Procurement Batch
            </h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Product</label>
                <select
                  required
                  value={batchForm.productId}
                  onChange={(e) => setBatchForm((b) => ({ ...b, productId: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Batch Number</label>
                <input
                  required
                  placeholder="e.g., FFO-2026-09"
                  value={batchForm.batchNumber}
                  onChange={(e) => setBatchForm((b) => ({ ...b, batchNumber: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Quantity Received</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={batchForm.quantityReceived}
                  onChange={(e) =>
                    setBatchForm((b) => ({ ...b, quantityReceived: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Procurement Date</label>
                <input
                  type="date"
                  required
                  value={batchForm.procurementDate}
                  onChange={(e) =>
                    setBatchForm((b) => ({ ...b, procurementDate: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Expected Expiry Date</label>
                <input
                  type="date"
                  required
                  value={batchForm.expectedExpiryDate}
                  onChange={(e) =>
                    setBatchForm((b) => ({ ...b, expectedExpiryDate: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Cost Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={batchForm.costPrice}
                  onChange={(e) =>
                    setBatchForm((b) => ({ ...b, costPrice: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Selling Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={batchForm.sellingPrice}
                  onChange={(e) =>
                    setBatchForm((b) => ({ ...b, sellingPrice: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBatchModal(false)}
                className="rounded-xl border border-[#D8DDD3] px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white"
              >
                Save Batch
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Wastage Modal */}
      {wastageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleRecordWastage}
            className="w-full max-w-md rounded-2xl border border-[#E4E7DF] bg-white p-6 shadow-xl"
          >
            <h3 className="font-display text-lg font-bold text-[#202824]">
              Record Produce Wastage / Write-off
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold">Product</label>
                <select
                  required
                  value={wastageForm.productId}
                  onChange={(e) => setWastageForm((w) => ({ ...w, productId: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.availableQuantity} {p.unit} left)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Type</label>
                <select
                  value={wastageForm.type}
                  onChange={(e) =>
                    setWastageForm((w) => ({
                      ...w,
                      type: e.target.value as 'WASTAGE' | 'EXPIRED_WRITE_OFF',
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                >
                  <option value="WASTAGE">Spoilage / Damage Wastage</option>
                  <option value="EXPIRED_WRITE_OFF">Expired Batch Write-off</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Quantity</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={wastageForm.quantity}
                  onChange={(e) =>
                    setWastageForm((w) => ({ ...w, quantity: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold">Reason</label>
                <input
                  required
                  minLength={3}
                  value={wastageForm.reason}
                  onChange={(e) => setWastageForm((w) => ({ ...w, reason: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWastageModal(false)}
                className="rounded-xl border border-[#D8DDD3] px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Record Wastage
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
