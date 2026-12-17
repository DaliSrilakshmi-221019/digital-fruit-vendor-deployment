import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShoppingCart, User, X, LogOut, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Logo } from './Logo';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'ADMIN' ? '/admin' : user?.role === 'VENDOR' ? '/vendor' : '/customer';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-semibold transition-colors ${
      isActive ? 'text-[#087F5B]' : 'text-[#202824] hover:text-[#087F5B]'
    }`;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E7DF] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" aria-label="FreshFlow Home">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>
          <NavLink to="/register?role=VENDOR" className="text-sm font-semibold text-[#202824] hover:text-[#087F5B]">
            Become a Vendor
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About
          </NavLink>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/cart"
            aria-label="Shopping cart"
            className="relative flex items-center gap-2 rounded-xl border border-[#E4E7DF] bg-[#FAFAF5] px-3.5 py-2 text-sm font-semibold text-[#202824] transition hover:border-[#087F5B] hover:text-[#087F5B]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Cart</span>
            {cart.itemCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#087F5B] px-1.5 text-xs font-bold text-[#D9F99D]">
                {cart.itemCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to={dashboardPath}
                className="flex items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#066448]"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
                className="rounded-xl border border-[#E4E7DF] p-2 text-[#526058] hover:bg-gray-100 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl border border-[#D8DDD3] px-4 py-2 text-sm font-semibold text-[#202824] transition hover:bg-[#FAFAF5]"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-[#087F5B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#066448]"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/cart"
            aria-label="Shopping cart"
            className="relative rounded-xl border border-[#E4E7DF] p-2 text-[#202824]"
          >
            <ShoppingCart className="h-5 w-5" />
            {cart.itemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#087F5B] px-1 text-[11px] font-bold text-[#D9F99D]">
                {cart.itemCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="rounded-xl border border-[#E4E7DF] p-2 text-[#202824]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E4E7DF] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/shop" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Shop
            </NavLink>
            <Link
              to="/register?role=VENDOR"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-semibold text-[#202824]"
            >
              Become a Vendor
            </Link>
            <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              About
            </NavLink>
            <hr className="border-[#E4E7DF]" />
            {user ? (
              <>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl bg-[#087F5B] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <User className="h-4 w-4" />
                  My Dashboard ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl border border-red-200 px-4 py-2.5 text-left text-sm font-semibold text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#D8DDD3] px-4 py-2.5 text-center text-sm font-semibold text-[#202824]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#087F5B] px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
