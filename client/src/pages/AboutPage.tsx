import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, ShieldCheck, TrendingDown, Users } from 'lucide-react';

export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
    <div className="grid items-center gap-10 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <span className="rounded-full bg-[#E6F4EF] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#087F5B]">
          Our Heritage & Mission
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold text-[#202824] sm:text-5xl">
          Upgrading Local Fruit Vending with Smart Inventory
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#526058]">
          FreshFlow evolved from <strong>Digital Fruit Vendor (FreshFruits)</strong>, a family-run
          fruit business founded by <strong>Mojala Srinivasrao</strong> dedicated to delivering
          fresh produce from local farms to households at honest prices.
        </p>
        <p className="mt-3 text-base leading-relaxed text-[#526058]">
          While traditional roadside and neighborhood fruit vendors work hard to source quality
          produce, they often lack digital tools to track batch shelf-life, monitor stock velocity,
          and reach local customers online—leading to avoidable spoilage and lost income.
        </p>
      </div>

      <div className="lg:col-span-5">
        <div className="overflow-hidden rounded-2xl border border-[#E4E7DF] bg-white p-3 shadow-sm">
          <img
            src="/assets/vendor.jpg"
            alt="Local fruit vendor heritage"
            className="h-72 w-full rounded-xl object-cover"
          />
          <p className="mt-3 px-2 pb-1 text-xs font-medium text-[#526058]">
            Supporting local fruit vendors with modern inventory intelligence and digital storefronts.
          </p>
        </div>
      </div>
    </div>

    <div className="mt-14 grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-[#E4E7DF] bg-white p-7">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
          <TrendingDown className="h-5 w-5" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold text-[#202824]">
          The Traditional Fruit Selling Problem
        </h2>
        <ul className="mt-4 space-y-2.5 text-sm text-[#526058]">
          <li>• No batch-level tracking of procurement dates vs. expected expiry.</li>
          <li>• Perishable produce spoils before timely clearance discounts are applied.</li>
          <li>• Paper ledgers obscure true inventory valuation, wastage, and top-selling items.</li>
          <li>• Local vendors lack an online ordering channel with verified delivery workflows.</li>
        </ul>
      </div>

      <div className="rounded-2xl border border-[#E4E7DF] bg-white p-7">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6F4EF] text-[#087F5B]">
          <Leaf className="h-5 w-5" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold text-[#202824]">
          The FreshFlow Digital Solution
        </h2>
        <ul className="mt-4 space-y-2.5 text-sm text-[#526058]">
          <li>• Procurement batch tracking with configurable low-stock and near-expiry thresholds.</li>
          <li>• Transparent rule-based discount suggestions to clear ripening stock early.</li>
          <li>• Server-validated cart, stock reservation, and FEFO deduction on every order.</li>
          <li>• Dedicated Customer, Vendor, and Administrator portals with role-based access control.</li>
        </ul>
      </div>
    </div>

    <div className="mt-12 grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-6">
        <Users className="h-6 w-6 text-[#087F5B]" />
        <h3 className="mt-3 font-display text-xl font-bold text-[#202824]">Benefits for Vendors</h3>
        <p className="mt-2 text-sm leading-relaxed text-[#526058]">
          Digitize your catalog in minutes, gain clear visibility into cost vs. retail valuation,
          track wastage reasons, and grow repeat orders from nearby customers.
        </p>
      </div>
      <div className="rounded-2xl border border-[#E4E7DF] bg-[#FAFAF5] p-6">
        <ShieldCheck className="h-6 w-6 text-[#087F5B]" />
        <h3 className="mt-3 font-display text-xl font-bold text-[#202824]">
          Benefits for Customers
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#526058]">
          Shop verified orchard harvests with real-time stock accuracy, seasonal discounts, saved
          delivery addresses, and clear order tracking from packing to doorstep.
        </p>
      </div>
    </div>

    <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#14532D] p-8 text-white">
      <div>
        <h2 className="font-display text-2xl font-bold">Ready to experience FreshFlow?</h2>
        <p className="mt-1 text-sm text-emerald-100">
          Browse today’s orchard harvests or register your local fruit store.
        </p>
      </div>
      <div className="flex gap-3">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 rounded-xl bg-[#D9F99D] px-5 py-2.5 text-sm font-bold text-[#14532D] hover:bg-[#ECFCCB]"
        >
          <span>Shop Fruits</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/register?role=VENDOR"
          className="rounded-xl border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
        >
          Vendor Sign Up
        </Link>
      </div>
    </div>
  </div>
);
