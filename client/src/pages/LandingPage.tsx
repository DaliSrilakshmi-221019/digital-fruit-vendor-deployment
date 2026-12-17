import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Leaf,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import { FruitImage } from '../components/FruitImage';
import { ProductCard } from '../components/ProductCard';
import { SkeletonCard } from '../components/SkeletonCard';
import { api } from '../services/api';
import { FruitCategory, Product } from '../types';

const CATEGORIES: Array<{ name: FruitCategory; desc: string; image: string }> = [
  { name: 'Orchard', desc: 'Apples, guavas & pomegranates', image: '/assets/fruits/apple.jpg' },
  { name: 'Tropical', desc: 'Mangoes, bananas & pineapples', image: '/assets/fruits/mango.svg' },
  { name: 'Citrus', desc: 'Oranges & vitamin-rich citrus', image: '/assets/fruits/orange.svg' },
  { name: 'Berries', desc: 'Strawberries & mountain berries', image: '/assets/fruits/strawberry.svg' },
  { name: 'Exotic', desc: 'Dragon fruit & green kiwis', image: '/assets/fruits/dragon.jpg' },
  { name: 'Seasonal', desc: 'Peak harvest specials', image: '/assets/fruits/watermelon.svg' },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [featured, setFeatured] = useState<Product[]>([]);
  const [seasonal, setSeasonal] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<{ success: boolean; data: { items: Product[] } }>('/products?featured=true&limit=4'),
      api.get<{ success: boolean; data: { items: Product[] } }>('/products?seasonal=true&limit=4'),
    ])
      .then(([featRes, seasRes]) => {
        if (!active) return;
        setFeatured(featRes.data.data.items);
        setSeasonal(seasRes.data.data.items);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(searchQuery.trim() ? `/shop?search=${encodeURIComponent(searchQuery.trim())}` : '/shop');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E4E7DF] bg-[#14532D] text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#D9F99D]">
              <Leaf className="h-3.5 w-3.5" />
              <span>Smarter Inventory. Fresher Produce. Better Business.</span>
            </div>

            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Orchard-Fresh Fruit, <span className="text-[#D9F99D]">Zero-Waste</span> Supply.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              FreshFlow connects local fruit vendors and growers directly with households through
              batch-level shelf-life tracking, rule-based clearance pricing, and real-time order
              fulfillment.
            </p>

            <form onSubmit={handleSearchSubmit} className="mt-7 flex max-w-xl flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search mangoes, apples, guava, berries..."
                  aria-label="Search fresh fruits"
                  className="w-full rounded-xl border border-white/20 bg-white py-3 pl-10 pr-4 text-sm text-[#202824] placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#D9F99D]"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#D9F99D] px-6 py-3 text-sm font-bold text-[#14532D] transition hover:bg-[#ECFCCB]"
              >
                Search Fruits
              </button>
            </form>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-[#087F5B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#066448]"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register?role=VENDOR"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Store className="h-4 w-4" />
                <span>Become a Vendor</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-3.5">
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-xl">
                  <FruitImage
                    src="/assets/fruits/apple.jpg"
                    alt="Fresh crisp Himachal apples"
                    className="h-44 w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-xl">
                  <FruitImage
                    src="/assets/fruits/guava.jpg"
                    alt="Hand-picked pink guava"
                    className="h-36 w-full object-cover"
                  />
                </div>
              </div>
              <div className="space-y-3.5 pt-6">
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-xl">
                  <FruitImage
                    src="/assets/fruits/dragon.jpg"
                    alt="Fresh exotic dragon fruit"
                    className="h-36 w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/10 shadow-xl">
                  <video
                    autoPlay
                    muted
                    loop
                    playsInline
                    poster="/assets/fruits/pomegranate.png"
                    className="h-44 w-full object-cover"
                  >
                    <source src="/assets/hero-orchard.mp4" type="video/mp4" />
                  </video>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Platform Statistics (clearly labeled demo/sample metrics) */}
      <section className="border-b border-[#E4E7DF] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#087F5B]">
              Platform Snapshot (Sample Demo Metrics)
            </span>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { label: 'Verified Local Vendors', value: '24+' },
              { label: 'Fresh Fruit Varieties', value: '60+' },
              { label: 'Spoilage Reduction Goal', value: '32%' },
              { label: 'Same-Day Batch Dispatch', value: '96%' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-4">
                <p className="tabular-nums font-display text-2xl font-extrabold text-[#087F5B] sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-medium text-[#526058] sm:text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Fruits */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              Curated Harvest
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#202824]">Featured Fruits</h2>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F5B] hover:underline"
          >
            <span>View all fruits</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, idx) => <SkeletonCard key={idx} />)
            : featured.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>

      {/* Categories */}
      <section className="border-y border-[#E4E7DF] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              Browse by Produce Type
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#202824]">
              Fruit Categories
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                to={`/shop?category=${cat.name}`}
                className="group flex items-center gap-4 rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-4 transition hover:border-[#087F5B] hover:bg-white hover:shadow-sm"
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white">
                  <FruitImage
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#202824] group-hover:text-[#087F5B]">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#526058]">{cat.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Seasonal Collections */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              <Sparkles className="h-3.5 w-3.5" /> Peak Season
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#202824]">
              Seasonal Collections
            </h2>
          </div>
          <Link
            to="/shop?seasonal=true"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F5B] hover:underline"
          >
            <span>Shop seasonal</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, idx) => <SkeletonCard key={idx} />)
            : seasonal.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>

      {/* How FreshFlow Works */}
      <section className="border-y border-[#E4E7DF] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              How FreshFlow Works
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#202824]">
              From Farm Crate to Kitchen Table
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: <Clock className="h-6 w-6 text-[#087F5B]" />,
                title: 'Batch-Tracked Procurement',
                desc: 'Vendors log procurement dates, cost prices, and expected shelf life per batch in real time.',
              },
              {
                step: '02',
                icon: <BarChart3 className="h-6 w-6 text-[#087F5B]" />,
                title: 'Rule-Based Smart Pricing',
                desc: 'When batches approach expiry, FreshFlow recommends tiered clearance discounts so fresh fruit sells instead of spoiling.',
              },
              {
                step: '03',
                icon: <Truck className="h-6 w-6 text-[#087F5B]" />,
                title: 'FEFO Order Fulfillment',
                desc: 'Customer orders automatically deduct from earliest-expiring healthy stock with transparent status tracking.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F4EF]">
                    {item.icon}
                  </div>
                  <span className="font-display text-2xl font-extrabold text-[#087F5B]/30">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold text-[#202824]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#526058]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits for Customers & Vendors */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E4E7DF] bg-white p-8 shadow-sm">
            <span className="rounded-full bg-[#E6F4EF] px-3 py-1 text-xs font-bold text-[#087F5B]">
              For Households & Buyers
            </span>
            <h3 className="mt-4 font-display text-2xl font-bold text-[#202824]">
              Verified Freshness & Fair Prices
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-[#526058]">
              {[
                'Direct access to approved local fruit vendors and family orchards.',
                'Transparent origin details, live stock counts, and near-expiry savings.',
                'Persistent cart, saved addresses, and step-by-step order tracking.',
                'Zero hidden markups — free delivery on orders ₹500 and above.',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#087F5B]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#14532D]/15 bg-[#14532D] p-8 text-white shadow-sm">
            <span className="rounded-full bg-[#D9F99D] px-3 py-1 text-xs font-bold text-[#14532D]">
              For Fruit Vendors
            </span>
            <h3 className="mt-4 font-display text-2xl font-bold">
              Cut Spoilage & Grow Margins
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-emerald-100">
              {[
                'Smart inventory alerts for low stock, near-expiry, and expired lots.',
                'One-click rule-based promotional discounts to clear ripening fruit fast.',
                'Wastage logging, inventory valuation, and stock movement audit trails.',
                'Daily, weekly, and monthly revenue analytics with top-selling insights.',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D9F99D]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Demo Testimonials */}
      <section className="border-t border-[#E4E7DF] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              Demo Testimonials (Sample Content)
            </span>
            <h2 className="mt-1 font-display text-3xl font-bold text-[#202824]">
              Trusted by Growers & Families
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                quote:
                  'Tracking expiry batches cut our weekend mango spoilage dramatically. Applying a 20% clearance rule two days early clears crates reliably.',
                author: 'Mojala Srinivasrao',
                role: 'Founder, FreshFruits Family Orchard (Demo)',
              },
              {
                quote:
                  'I can check live stock before ordering and always receive crisp guavas and pomegranates directly from local vendors.',
                author: 'Ananya Verma',
                role: 'Customer, Visakhapatnam (Demo)',
              },
              {
                quote:
                  'Having vendor approvals, order oversight, and inventory analytics in one dashboard keeps marketplace quality high.',
                author: 'Kavitha Reddy',
                role: 'Partner, Deccan Harvest Co. (Demo)',
              },
            ].map((item) => (
              <blockquote
                key={item.author}
                className="flex flex-col justify-between rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-6"
              >
                <p className="text-sm leading-relaxed text-[#202824]">“{item.quote}”</p>
                <footer className="mt-4 border-t border-[#E4E7DF] pt-3">
                  <p className="text-sm font-bold text-[#202824]">{item.author}</p>
                  <p className="text-xs text-[#526058]">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
