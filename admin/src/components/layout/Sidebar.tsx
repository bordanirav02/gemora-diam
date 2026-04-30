import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingBag, Package, Users, Star,
  Tag, BarChart3, Bell, Settings, LogOut,
} from 'lucide-react';
import { useAdminAuthStore } from '../../store/adminAuthStore';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/axios';

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard', to: '/' },
  { icon: ShoppingBag, label: 'Orders', to: '/orders' },
  { icon: Package, label: 'Products', to: '/products' },
  { icon: Users, label: 'Customers', to: '/customers' },
  { icon: Star, label: 'Reviews', to: '/reviews' },
  { icon: Tag, label: 'Coupons', to: '/coupons' },
  { icon: BarChart3, label: 'Analytics', to: '/analytics' },
  { icon: Bell, label: 'Notifications', to: '/notifications' },
];

export default function Sidebar() {
  const { pathname } = useLocation();
  const { user, logout } = useAdminAuthStore();
  const navigate = useNavigate();

  function handleLogout() {
    api.post('/auth/logout').catch(() => {});
    logout();
    navigate('/login');
  }

  return (
    <aside className="w-60 bg-sidebar flex flex-col shrink-0 overflow-y-auto">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <p className="text-white font-semibold tracking-widest text-sm uppercase">Gemora Diam</p>
        <p className="text-white/40 text-xs mt-0.5">Admin Panel</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4">
        {NAV.map(({ icon: Icon, label, to }) => {
          const active = to === '/' ? pathname === '/' : pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-6 py-3 text-sm font-sans transition-colors duration-200 border-l-2 ${
                active
                  ? 'border-sidebar-active text-sidebar-active bg-white/5'
                  : 'border-transparent text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User + logout */}
      <div className="border-t border-white/10 px-6 py-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-white text-xs font-semibold">
            {user?.firstName?.[0]}
          </div>
          <div className="min-w-0">
            <p className="text-white text-xs font-medium truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-white/40 text-xs truncate">{user?.role}</p>
          </div>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-2 text-white/50 hover:text-white transition-colors text-xs">
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </aside>
  );
}
