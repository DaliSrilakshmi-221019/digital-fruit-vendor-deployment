import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FruitImage } from '../../components/FruitImage';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { FruitCategory, Product, ProductUnit } from '../../types';

const CATEGORIES: FruitCategory[] = [
  'Orchard',
  'Tropical',
  'Citrus',
  'Berries',
  'Exotic',
  'Melons',
  'Seasonal',
];
const UNITS: ProductUnit[] = ['kg', 'dozen', 'piece', 'box', '500g'];

const initialForm = {
  name: '',
  description: '',
  category: 'Orchard' as FruitCategory,
  unit: 'kg' as ProductUnit,
  pricePerUnit: 100,
  discountPercent: 0,
  availableQuantity: 25,
  lowStockThreshold: 10,
  origin: '',
  isAvailable: true,
  isSeasonal: false,
  isFeatured: false,
  image: '/assets/fruits/apple.jpg',
};

export const VendorProductsSection: React.FC<{ isApproved: boolean }> = ({ isApproved }) => {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(initialForm);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: Product[] }>('/products/vendor/mine');
      setProducts(res.data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const openNewModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingId(p._id);
    setForm({
      name: p.name,
      description: p.description,
      category: p.category,
      unit: p.unit,
      pricePerUnit: p.pricePerUnit,
      discountPercent: p.discountPercent,
      availableQuantity: p.availableQuantity,
      lowStockThreshold: p.lowStockThreshold,
      origin: p.origin || '',
      isAvailable: p.isAvailable,
      isSeasonal: p.isSeasonal,
      isFeatured: p.isFeatured,
      image: p.images?.[0] || '/assets/fruits/apple.jpg',
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post<{ success: boolean; data: { imageUrl: string } }>(
        '/products/upload-image',
        fd,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setForm((prev) => ({ ...prev, image: res.data.data.imageUrl }));
      showToast('Image uploaded');
    } catch (err) {
      showToast(getErrorMessage(err, 'Image upload failed'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        description: form.description,
        category: form.category,
        unit: form.unit,
        pricePerUnit: Number(form.pricePerUnit),
        discountPercent: Number(form.discountPercent),
        availableQuantity: Number(form.availableQuantity),
        lowStockThreshold: Number(form.lowStockThreshold),
        origin: form.origin,
        isAvailable: form.isAvailable,
        isSeasonal: form.isSeasonal,
        isFeatured: form.isFeatured,
        images: [form.image || '/assets/fruits/apple.jpg'],
      };

      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated');
      } else {
        await api.post('/products', payload);
        showToast('Product added to marketplace');
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to save product'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      showToast(`${deleteTarget.name} deleted`, 'info');
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete product'), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#202824]">Product Catalog</h2>
          <p className="text-xs text-[#526058]">
            Manage your fruit listings, pricing, stock availability, and orchard images.
          </p>
        </div>
        <button
          type="button"
          disabled={!isApproved}
          onClick={openNewModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#066448] disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
          <span>Add Fruit Product</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#E4E7DF] bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E4E7DF] bg-[#FAFAF5] text-xs font-semibold text-[#526058]">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7DF]">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#526058]">
                  Loading products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#526058]">
                  No products listed yet. Add your first fruit product above.
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p._id} className="hover:bg-[#FAFAF5]/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <FruitImage
                        src={p.images?.[0]}
                        alt={p.name}
                        className="h-11 w-11 rounded-xl object-cover"
                      />
                      <div>
                        <p className="font-semibold text-[#202824]">{p.name}</p>
                        <p className="text-xs text-[#526058]">{p.origin || 'Local Farm'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">{p.category}</td>
                  <td className="tabular-nums px-4 py-3 font-semibold">
                    ₹{p.pricePerUnit}/{p.unit}
                    {p.discountPercent > 0 && (
                      <span className="ml-1.5 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-800">
                        -{p.discountPercent}%
                      </span>
                    )}
                  </td>
                  <td className="tabular-nums px-4 py-3">
                    <span
                      className={
                        p.availableQuantity <= p.lowStockThreshold
                          ? 'font-bold text-amber-700'
                          : 'font-medium text-[#202824]'
                      }
                    >
                      {p.availableQuantity} {p.unit}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.isAvailable ? 'ACTIVE' : 'DEPLETED'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        aria-label={`Edit ${p.name}`}
                        className="rounded-lg p-2 text-[#526058] hover:bg-[#E6F4EF] hover:text-[#087F5B]"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Delete ${p.name}`}
                        className="rounded-lg p-2 text-[#526058] hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <form
            onSubmit={handleSubmit}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E4E7DF] bg-white p-6 shadow-xl"
          >
            <h3 className="font-display text-xl font-bold text-[#202824]">
              {editingId ? 'Edit Fruit Product' : 'Add New Fruit Product'}
            </h3>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Fruit Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Category</label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, category: e.target.value as FruitCategory }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold">Unit</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value as ProductUnit }))}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                >
                  {UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold">Price per Unit (₹)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.pricePerUnit}
                  onChange={(e) => setForm((f) => ({ ...f, pricePerUnit: Number(e.target.value) }))}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Discount (%)</label>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={form.discountPercent}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, discountPercent: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Available Quantity</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.availableQuantity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, availableQuantity: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold">Low-Stock Alert Threshold</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.lowStockThreshold}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, lowStockThreshold: Number(e.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Farm Origin</label>
                <input
                  value={form.origin}
                  onChange={(e) => setForm((f) => ({ ...f, origin: e.target.value }))}
                  placeholder="e.g., Ratnagiri, Maharashtra"
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Product Description</label>
                <textarea
                  required
                  minLength={10}
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold">Product Image URL or Upload</label>
                <div className="mt-1 flex gap-2">
                  <input
                    value={form.image}
                    onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                    className="flex-1 rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#087F5B] px-3 py-2 text-xs font-semibold text-[#087F5B] hover:bg-[#E6F4EF]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 sm:col-span-2 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.checked }))}
                  />
                  <span>Active in Marketplace</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isSeasonal}
                    onChange={(e) => setForm((f) => ({ ...f, isSeasonal: e.target.checked }))}
                  />
                  <span>Seasonal</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                  />
                  <span>Featured</span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[#D8DDD3] px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#087F5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#066448]"
              >
                {editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name}?`}
        description="This permanently removes the product listing from the marketplace."
        confirmLabel="Delete Product"
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
