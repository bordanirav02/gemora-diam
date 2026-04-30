import { useLocation, Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/axios';

const TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/orders': 'Orders',
  '/products': 'Products',
  '/customers': 'Customers',
  '/reviews': 'Reviews',
  '/coupons': 'Coupons',
  '/analytics': 'Analytics',
  '/notifications': 'Notifications',
};

export default function TopBar() {
  const { pathname } = useLocation();
  const title = TITLES[pathname] || 'Admin';

  const { data: notifData } = useQuery({
    queryKey: ['unread-notifs'],
    queryFn: () => api.get('/notifications?isRead=false&limit=1').then((r) => r.data.pagination?.total || 0),
    refetchInterval: 30000,
  });
  const unread = Number(notifData) || 0;

  return (
    <header className="bg-surface border-b border-border px-6 py-4 flex items-center justify-between">
      <h1 className="font-semibold text-text-primary text-base">{title}</h1>
      <div className="flex items-center gap-4">
        <Link to="/notifications" className="relative text-text-secondary hover:text-text-primary transition-colors">
          <Bell size={18} />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-danger text-white text-[9px] rounded-full flex items-center justify-center font-sans">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
