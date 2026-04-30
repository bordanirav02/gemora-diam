import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import api from '../lib/axios';
import { formatDate } from '../lib/formatters';
import toast from 'react-hot-toast';

interface Coupon { _id: string; code: string; type: string; value: number; usageCount: number; usageLimit?: number; validFrom: string; validUntil: string; isActive: boolean }

export default function Coupons() {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: '', type: 'percent', value: 10, minOrderAmount: '', usageLimit: '', validFrom: '', validUntil: '', isActive: true });
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['coupons'],
    queryFn: () => api.get('/coupons').then((r) => r.data.data),
  });
  const coupons: Coupon[] = data || [];

  const { mutate: create, isPending } = useMutation({
    mutationFn: () => api.post('/coupons', {
      ...form,
      value: Number(form.value),
      minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : undefined,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['coupons'] }); setShowForm(false); toast.success('Coupon created'); },
    onError: (e: { response?: { data?: { message?: string } } }) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const { mutate: del } = useMutation({
    mutationFn: (id: string) => api.delete(`/coupons/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['coupons'] }); toast.success('Coupon deleted'); },
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="font-semibold text-sm">{coupons.length} Coupons</h2>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 bg-sidebar text-white px-3 py-1.5 rounded text-xs font-medium">
          <Plus size={13} /> Create Coupon
        </button>
      </div>

      {showForm && (
        <div className="bg-surface border border-border rounded-lg p-5">
          <h3 className="font-semibold text-sm mb-4">New Coupon</h3>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-medium text-text-secondary mb-1">Code</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent uppercase" /></div>
            <div><label className="block text-xs font-medium text-text-secondary mb-1">Type</label><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent"><option value="percent">Percent Off</option><option value="fixed">Fixed Amount</option><option value="free_shipping">Free Shipping</option></select></div>
            <div><label className="block text-xs font-medium text-text-secondary mb-1">Value</label><input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent" /></div>
            <div><label className="block text-xs font-medium text-text-secondary mb-1">Min Order ($)</label><input type="number" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent" /></div>
            <div><label className="block text-xs font-medium text-text-secondary mb-1">Usage Limit</label><input type="number" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent" /></div>
            <div><label className="block text-xs font-medium text-text-secondary mb-1">Valid From</label><input type="datetime-local" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent" /></div>
            <div><label className="block text-xs font-medium text-text-secondary mb-1">Valid Until</label><input type="datetime-local" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent" /></div>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => create()} disabled={isPending} className="bg-sidebar text-white px-4 py-1.5 rounded text-xs font-medium disabled:opacity-50">Create</button>
            <button onClick={() => setShowForm(false)} className="border border-border px-4 py-1.5 rounded text-xs">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <table className="w-full text-xs">
          <thead><tr className="border-b border-border bg-bg"><th className="px-4 py-3 text-left font-medium text-text-secondary">Code</th><th className="px-4 py-3 text-left font-medium text-text-secondary">Type</th><th className="px-4 py-3 text-left font-medium text-text-secondary">Value</th><th className="px-4 py-3 text-left font-medium text-text-secondary">Usage</th><th className="px-4 py-3 text-left font-medium text-text-secondary">Expires</th><th className="px-4 py-3 text-left font-medium text-text-secondary">Status</th><th className="px-4 py-3" /></tr></thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              <tr><td colSpan={7} className="px-4 py-3 text-text-secondary">Loading...</td></tr>
            ) : coupons.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-mono font-medium text-accent">{c.code}</td>
                <td className="px-4 py-3 capitalize text-text-secondary">{c.type}</td>
                <td className="px-4 py-3">{c.type === 'percent' ? `${c.value}%` : c.type === 'fixed' ? `$${c.value}` : 'Free'}</td>
                <td className="px-4 py-3">{c.usageCount}{c.usageLimit ? `/${c.usageLimit}` : ''}</td>
                <td className="px-4 py-3 text-text-secondary">{formatDate(c.validUntil)}</td>
                <td className="px-4 py-3"><span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{c.isActive ? 'Active' : 'Inactive'}</span></td>
                <td className="px-4 py-3"><button onClick={() => del(c._id)} className="text-danger hover:opacity-70"><Trash2 size={13} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
