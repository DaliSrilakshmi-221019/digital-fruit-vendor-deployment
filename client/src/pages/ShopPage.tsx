import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { ProductCard } from '../components/ProductCard';
import { SkeletonCard } from '../components/SkeletonCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../services/api';
import { Product } from '../types';

const CATEGORIES = ['ALL', 'Orchard', 'Tropical', 'Citrus', 'Berries', 'Exotic', 'Melons', 'Seasonal'];

export const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'ALL');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('inStock') === 'true');
  const [seasonalOnly, setSeasonalOnly] = useState(searchParams.get('seasonal') === 'true');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category !== 'ALL') params.set('category', category);
      if (sort) params.set('sort', sort);
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      if (inStockOnly) params.set('inStock', 'true');
      if (seasonalOnly) params.set('seasonal', 'true');
      params.set('page', String(page));
      params.set('limit', '8');

      const res = await api.get<{
        success: boolean;
        data: { items: Product[]; pagination: { totalPages: number } };
      }>(`/products?${params.toString()}`);

      setProducts(res.data.data.items);
      setTotalPages(res.data.data.pagination.totalPages);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load marketplace products'));
    } finally {
      setLoading(false);
    }
  }, [search, category, sort, minPrice, maxPrice, inStockOnly, seasonalOnly, page]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (user?.role !== 'CUSTOMER') return;
    api
      .get<{ success: boolean; data: Product[] }>('/users/wishlist')
      .then((res) => setWishlistIds(new Set(res.data.data.map((p) => p._id))))
      .catch(() => undefined);
  }, [user]);

  const handleToggleWishlist = async (productId: string) => {
    if (!user || user.role !== 'CUSTOMER') {
      showToast('Sign in as a customer to save items to your wishlist', 'info');
      return;
    }
    try {
      const res = await api.post<{ success: boolean; data: { saved: boolean } }>(
        `/users/wishlist/${productId}`
      );
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (res.data.data.saved) next.add(productId);
        else next.delete(productId);
        return next;
      });
      showToast(res.data.data.saved ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update wishlist'), 'error');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('ALL');
    setSort('newest');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSeasonalOnly(false);
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
            FreshFlow Marketplace
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-[#202824]">
            Browse Orchard Harvests
          </h1>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="text-sm font-semibold text-[#087F5B] hover:underline"
        >
          Reset all filters
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 rounded-2xl border border-[#E4E7DF] bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search fruits, origin, or varieties..."
              aria-label="Search marketplace"
              className="w-full rounded-xl border border-[#D8DDD3] bg-[#FAFAF5] py-2.5 pl-10 pr-4 text-sm focus:border-[#087F5B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#D8DDD3] bg-[#FAFAF5] px-3 py-2.5">
              <Filter className="h-4 w-4 text-[#087F5B]" />
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by category"
                className="w-full bg-transparent text-sm font-medium focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? 'All Categories' : c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-3">
            <div className="flex items-center gap-2 rounded-xl border border-[#D8DDD3] bg-[#FAFAF5] px-3 py-2.5">
              <SlidersHorizontal className="h-4 w-4 text-[#087F5B]" />
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                aria-label="Sort products"
                className="w-full bg-transparent text-sm font-medium focus:outline-none"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="popular">Best Selling</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min ₹"
              aria-label="Minimum price"
              className="w-1/2 rounded-xl border border-[#D8DDD3] bg-[#FAFAF5] px-3 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
            />
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max ₹"
              aria-label="Maximum price"
              className="w-1/2 rounded-xl border border-[#D8DDD3] bg-[#FAFAF5] px-3 py-2.5 text-sm focus:border-[#087F5B] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-5 border-t border-[#E4E7DF] pt-3 text-sm">
          <label className="flex cursor-pointer items-center gap-2 font-medium text-[#202824]">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => {
                setInStockOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded accent-[#087F5B]"
            />
            <span>In Stock Only</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 font-medium text-[#202824]">
            <input
              type="checkbox"
              checked={seasonalOnly}
              onChange={(e) => {
                setSeasonalOnly(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded accent-[#087F5B]"
            />
            <span>Seasonal Specials</span>
          </label>
        </div>
      </div>

      {/* Product Grid */}
      {error && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, idx) => <SkeletonCard key={idx} />)
          : products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                isWishlisted={wishlistIds.has(product._id)}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
      </div>

      {!loading && products.length === 0 && (
        <div className="mt-8">
          <EmptyState
            title="No fruits matched your filters"
            description="Try clearing your search term or expanding the price range to explore all available harvests."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl bg-[#087F5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#066448]"
              >
                Show All Fruits
              </button>
            }
          />
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl border border-[#D8DDD3] bg-white px-4 py-2 text-sm font-semibold text-[#202824] disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-3 text-sm font-medium text-[#526058]">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-[#D8DDD3] bg-white px-4 py-2 text-sm font-semibold text-[#202824] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};
