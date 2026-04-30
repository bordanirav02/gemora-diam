import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Package, Star, Users, ShoppingBag } from 'lucide-react';
import api from '../lib/axios';
import { formatDate } from '../lib/formatters';

const ICONS: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  new_order: ShoppingBag,
  low_stock: Package,
  new_review: Star,
  new_user: Users,
  order_cancelled: ShoppingBag,
};

interface Notification { _id: string; type: string; title: string; message: string; isRead: boolean; createdAt: string }

export default function Notifications() {
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get('/notifications?limit=50').then((r) => r.data.data),
  });
  const notifications: Notification[] = data || [];

  const { mutate: markAll } = useMutation({
    mutationFn: () => api.put('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-sm">{notifications.length} Notifications</h2>
        <button onClick={() => markAll()} className="text-xs text-accent hover:underline">Mark all read</button>
      </div>
      {notifications.length === 0 ? (
        <div className="bg-surface border border-border rounded-lg p-8 text-center">
          <Bell size={32} className="text-text-secondary mx-auto mb-3" />
          <p className="text-text-secondary text-sm">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const Icon = ICONS[n.type] || Bell;
            return (
              <div key={n._id} className={`flex gap-3 p-4 rounded-lg border ${n.isRead ? 'bg-surface border-border' : 'bg-blue-50 border-blue-200'}`}>
                <Icon size={16} className={n.isRead ? 'text-text-secondary' : 'text-info'} />
                <div className="flex-1">
                  <p className="text-sm font-medium">{n.title}</p>
                  <p className="text-xs text-text-secondary">{n.message}</p>
                  <p className="text-[10px] text-text-secondary mt-1">{formatDate(n.createdAt)}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
