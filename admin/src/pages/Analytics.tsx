import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../lib/axios';
import { formatPrice } from '../lib/formatters';

const PIE_COLORS = ['#B8973A', '#111827', '#6B7280', '#E5E7EB', '#F59E0B', '#10B981'];

export default function Analytics() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const { data: revenue } = useQuery({
    queryKey: ['revenue', period],
    queryFn: () => api.get(`/analytics/revenue?period=${period}`).then((r) => r.data.data),
  });
  const { data: category } = useQuery({ queryKey: ['cat'], queryFn: () => api.get('/analytics/category-breakdown').then((r) => r.data.data) });
  const { data: topProducts } = useQuery({ queryKey: ['top-products'], queryFn: () => api.get('/analytics/top-products').then((r) => r.data.data) });
  const { data: userGrowth } = useQuery({ queryKey: ['user-growth'], queryFn: () => api.get('/analytics/new-users').then((r) => r.data.data) });

  return (
    <div className="space-y-6">
      {/* Revenue */}
      <div className="bg-surface border border-border rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-sm">Revenue Over Time</h2>
          <div className="flex gap-1">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button key={p} onClick={() => setPeriod(p)} className={`px-2 py-1 text-[10px] rounded capitalize ${period === p ? 'bg-sidebar text-white' : 'border border-border text-text-secondary'}`}>{p}</button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={revenue || []}>
            <defs><linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#B8973A" stopOpacity={0.2} /><stop offset="95%" stopColor="#B8973A" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="_id" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip formatter={(v: number) => formatPrice(v)} />
            <Area type="monotone" dataKey="revenue" stroke="#B8973A" fill="url(#r)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Category */}
        <div className="bg-surface border border-border rounded-lg p-5">
          <h2 className="font-semibold text-sm mb-4">Revenue by Category</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={category || []} dataKey="revenue" nameKey="_id" cx="50%" cy="50%" outerRadius={70} label={({ _id }) => _id}>
                {(category || []).map((_: unknown, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => formatPrice(v)} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* User Growth */}
        <div className="bg-surface border border-border rounded-lg p-5">
          <h2 className="font-semibold text-sm mb-4">New Customers (30 days)</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={userGrowth || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="_id" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 9 }} />
              <Tooltip />
              <Area type="monotone" dataKey="count" stroke="#3B82F6" fill="#DBEAFE" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Products */}
      <div className="bg-surface border border-border rounded-lg p-5">
        <h2 className="font-semibold text-sm mb-4">Top Selling Products</h2>
        <table className="w-full text-xs">
          <thead><tr className="border-b border-border"><th className="pb-2 text-left text-text-secondary font-medium">#</th><th className="pb-2 text-left text-text-secondary font-medium">Product</th><th className="pb-2 text-right text-text-secondary font-medium">Sales</th><th className="pb-2 text-right text-text-secondary font-medium">Price</th></tr></thead>
          <tbody className="divide-y divide-border">
            {(topProducts || []).map((p: { _id: string; name: string; salesCount: number; price: number }, i: number) => (
              <tr key={p._id}>
                <td className="py-2 text-text-secondary">{i + 1}</td>
                <td className="py-2 font-medium">{p.name}</td>
                <td className="py-2 text-right font-mono">{p.salesCount}</td>
                <td className="py-2 text-right font-mono">{formatPrice(p.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
