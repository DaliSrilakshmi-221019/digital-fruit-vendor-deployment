import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Logo';

export const Footer: React.FC = () => (
  <footer className="border-t border-[#E4E7DF] bg-[#14532D] text-emerald-50">
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
      <div className="md:col-span-2">
        <Logo dark subtitle />
        <p className="mt-4 max-w-md text-sm leading-relaxed text-emerald-100/85">
          Smarter Inventory. Fresher Produce. Better Business. Transforming traditional local fruit
          vending into a traceable, zero-waste digital marketplace.
        </p>
      </div>

      <div>
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#D9F99D]">
          Marketplace
        </h3>
        <ul className="mt-4 space-y-2.5 text-sm text-emerald-100/85">
          <li>
            <Link to="/shop" className="hover:text-white">
              Browse Fresh Fruits
            </Link>
          </li>
          <li>
            <Link to="/about" className="hover:text-white">
              Our Mission & Heritage
            </Link>
          </li>
          <li>
            <Link to="/register?role=VENDOR" className="hover:text-white">
              Become a Vendor
            </Link>
          </li>
          <li>
            <Link to="/login" className="hover:text-white">
              Account Sign In
            </Link>
          </li>
        </ul>
      </div>

      <div>
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#D9F99D]">
          Contact
        </h3>
        <ul className="mt-4 space-y-2.5 text-sm text-emerald-100/85">
          <li className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#D9F99D]" />
            <span>Visakhapatnam & Hyderabad Hubs</span>
          </li>
          <li className="flex items-center gap-2">
            <Phone className="h-4 w-4 shrink-0 text-[#D9F99D]" />
            <span>+91 98765 11111 (Demo)</span>
          </li>
          <li className="flex items-center gap-2">
            <Mail className="h-4 w-4 shrink-0 text-[#D9F99D]" />
            <span>hello@freshflow.demo</span>
          </li>
        </ul>
      </div>
    </div>

    <div className="border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-emerald-200/80 sm:flex-row sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} FreshFlow Platform. Upgraded from Digital Fruit Vendor.</p>
        <p>Demo platform — Simulated payments only, no real transactions processed.</p>
      </div>
    </div>
  </footer>
);
