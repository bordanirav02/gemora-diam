import { useQuery } from '@tanstack/react-query';
import { DollarSign, ShoppingBag, Users, TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../lib/axios';
import StatCard from '../components/ui/StatCard';
import { formatPrice } from '../lib/formatters';
import { Link } from 'react-router-dom';

const PIE_COLORS = ['#B8973A', '#111827', '#6B7280', '#E5E7EB', '#F59E0B', '#10B981'];

export default function Dashboard() {
  const { data: kpi, isLoading: kpiLoading } = useQuery({
    queryKey: ['kpi'],
    queryFn: () => api.get('/analytics/dashboard').then((r) => r.data.data),
    refetchInterval: 60000,
  });

  const { data: revenueData } = useQuery({
    queryKey: ['revenue', 'daily'],
    queryFn: () => api.get('/analytics/revenue?period=daily').then((r) => r.data.data),
  });

  const { data: categoryData } = useQuery({
    queryKey: ['category-breakdown'],
    queryFn: () => api.get('/analytics/category-breakdown').then((r) => r.data.data),
  });

  const { data: recentOrders } = useQuery({
    queryKey: ['recent-orders'],
    queryFn: () => api.get('/orders?limit=10').then((r) => r.data.data),
  });

  const { data: lowStock } = useQuery({
    queryKey: ['low-stock'],
    queryFn: () => api.get('/analytics/low-stock').then((r) => r.data.data),
  });

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Today's Revenue" value={formatPrice(kpi?.todayRevenue || 0)} change={kpi?.revenueChange} icon={<DollarSign size={16} />} loading={kpiLoading} />
        <StatCard title="Today's Orders" value={String(kpi?.todayOrders || 0)} icon={<ShoppingBag size={16} />} loading={kpiLoading} />
        <StatCard title="New Customers" value={String(kpi?.newUsers || 0)} icon={<Users size={16} />} loading={kpiLoading} />
        <StatCard title="Avg Order Value" value={formatPrice(kpi?.aov || 0)} icon={<TrendingUp size={16} />} loading={kpiLoading} />
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface border border-border rounded-lg p-5">
          <h2 className="font-semibold text-text-primary text-sm mb-4">Revenue (Last 30 Days)</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueData || []}>
              <defs>
                <linearGradient id="rv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#B8973A" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#B8973A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="_id" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => formatPrice(v)} />
              <Area type="monotone" dataKey="revenue" stroke="#B8973A" fill="url(#rv)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-surface border border-border rounded-lg p-5">
          <h2 className="font-semibold text-text-primary text-sm mb-4">Revenue by Category</h2>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={categoryData || []} dataKey="revenue" nameKey="_id" cx="50%" cy="50%" outerRadius={70} label={({ _id }) => _id}>
                {(categoryData || []).map((_: unknown, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => formatPrice(v)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent orders + Low stock */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-surface border border-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-text-primary text-sm">Recent Orders</h2>
            <Link to="/orders" className="text-xs text-accent hover:underline">View all</Link>
          </div>
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border"><th className="pb-2 text-left text-text-secondary font-medium">Order</th><th className="pb-2 text-left text-text-secondary font-medium">Status</th><th className="pb-2 text-right text-text-secondary font-medium">Total</th></tr></thead>
            <tbody className="divide-y divide-border">
              {(recentOrders || []).slice(0, 6).map((o: { _id: string; orderNumber: string; status: string; total: number }) => (
                <tr key={o._id}>
                  <td className="py-2"><Link to={`/orders/${o._id}`} className="text-accent hover:underline font-mono">{o.orderNumber}</Link></td>
                  <td className="py-2 capitalize text-text-secondary">{o.status}</td>
                  <td className="py-2 text-right font-mono">{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-surface border border-border rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-text-primary text-sm">Low Stock Alert</h2>
          </div>
          {(lowStock || []).length === 0 ? (
            <p className="text-xs text-text-secondary">All products are well-stocked.</p>
          ) : (
            <div className="space-y-2">
              {(lowStock || []).slice(0, 6).map((p: { _id: string; name: string; sku: string; stock: number }) => (
                <div key={p._id} className="flex items-center justify-between text-xs">
                  <span className="text-text-primary">{p.name}</span>
                  <span className={`font-mono font-medium ${p.stock === 0 ? 'text-danger' : 'text-warning'}`}>{p.stock} left</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
