import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Store, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { AppNotification } from '../types';
import { Logo } from '../components/Logo';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

interface DashboardLayoutProps {
  title: string;
  navItems: SidebarNavItem[];
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  navItems,
  children,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const res = await api.get<{
        success: boolean;
        data: { items: AppNotification[]; unreadCount: number };
      }>('/users/notifications');
      setNotifications(res.data.data.items);
      setUnreadCount(res.data.data.unreadCount);
    } catch {
      // silent fallback
    }
  };

  useEffect(() => {
    void loadNotifications();
  }, []);

  const markAllRead = async () => {
    await api.patch('/users/notifications/all/read').catch(() => undefined);
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
      isActive
        ? 'bg-[#087F5B] text-white shadow-sm'
        : 'text-[#202824] hover:bg-[#E6F4EF] hover:text-[#087F5B]'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 pb-6 pt-1">
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <Logo subtitle />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1 text-gray-500 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Dashboard navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={linkClass}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#E4E7DF] pt-4">
        <Link
          to="/shop"
          className="flex items-center gap-2.5 rounded-xl border border-[#E4E7DF] bg-[#FAFAF5] px-3.5 py-2.5 text-sm font-semibold text-[#202824] hover:border-[#087F5B] hover:text-[#087F5B]"
        >
          <Store className="h-4 w-4 text-[#087F5B]" />
          <span>Public Marketplace</span>
        </Link>
        <div className="rounded-xl bg-[#F3F4EC] p-3">
          <p className="truncate text-sm font-bold text-[#202824]">{user?.name}</p>
          <p className="truncate text-xs text-[#526058]">{user?.email}</p>
          <span className="mt-1.5 inline-block rounded-full bg-[#D9F99D] px-2 py-0.5 text-[10px] font-bold text-[#14532D]">
            {user?.role}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#FAFAF5]">
      <aside className="hidden w-64 shrink-0 border-r border-[#E4E7DF] bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 bg-white shadow-xl">{sidebarContent}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E4E7DF] bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-xl border border-[#E4E7DF] p-2 text-[#202824] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold text-[#202824] sm:text-xl">{title}</h1>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                if (!notifOpen) void loadNotifications();
              }}
              aria-label="Notifications"
              className="relative rounded-xl border border-[#E4E7DF] bg-[#FAFAF5] p-2 text-[#202824] hover:border-[#087F5B]"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#087F5B] px-1 text-[11px] font-bold text-[#D9F99D]">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E4E7DF] bg-white p-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-[#E4E7DF] pb-2">
                  <span className="text-sm font-bold text-[#202824]">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllRead()}
                      className="text-xs font-semibold text-[#087F5B] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#526058]">No notifications yet</p>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`rounded-xl p-2.5 text-xs ${
                          n.isRead ? 'bg-[#FAFAF5]' : 'border border-[#087F5B]/20 bg-[#E6F4EF]/50'
                        }`}
                      >
                        <p className="font-bold text-[#202824]">{n.title}</p>
                        <p className="mt-0.5 text-[#526058]">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};
