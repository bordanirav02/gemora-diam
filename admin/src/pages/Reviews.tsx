import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, Check, Trash2 } from 'lucide-react';
import api from '../lib/axios';
import { formatDate } from '../lib/formatters';
import toast from 'react-hot-toast';

interface Review { _id: string; product: { name: string; slug: string }; customer: { firstName: string; lastName: string }; rating: number; title: string; body: string; isApproved: boolean; isVerifiedPurchase: boolean; createdAt: string }

export default function Reviews() {
  const [filter, setFilter] = useState('pending');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['reviews', filter],
    queryFn: () => api.get('/reviews', { params: { isApproved: filter === 'approved' ? true : filter === 'pending' ? false : undefined } }).then((r) => r.data),
  });
  const reviews: Review[] = data?.data || [];

  const { mutate: approve } = useMutation({
    mutationFn: (id: string) => api.put(`/reviews/${id}/approve`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reviews'] }); toast.success('Review approved'); },
  });
  const { mutate: del } = useMutation({
    mutationFn: (id: string) => api.delete(`/reviews/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reviews'] }); toast.success('Review deleted'); },
  });

  return (
    <div className="space-y-4">
      <div className="flex gap-1">
        {['pending', 'approved', 'all'].map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1 text-xs rounded capitalize ${filter === f ? 'bg-sidebar text-white' : 'bg-surface border border-border text-text-secondary hover:border-sidebar'}`}>{f}</button>
        ))}
      </div>
      <div className="space-y-3">
        {isLoading ? (
          <div className="text-text-secondary text-sm">Loading...</div>
        ) : reviews.length === 0 ? (
          <div className="text-text-secondary text-sm">No reviews found.</div>
        ) : reviews.map((r) => (
          <div key={r._id} className="bg-surface border border-border rounded-lg p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <div className="flex">{[1,2,3,4,5].map((s) => <Star key={s} size={10} fill={s <= r.rating ? '#B8973A' : 'none'} color="#B8973A" />)}</div>
                  <span className="text-xs font-semibold">{r.title}</span>
                  {r.isVerifiedPurchase && <span className="text-[9px] bg-green-100 text-green-700 px-1 py-0.5 rounded">Verified</span>}
                </div>
                <p className="text-xs text-text-secondary mb-2">{r.body}</p>
                <div className="flex gap-3 text-[10px] text-text-secondary">
                  <span>{r.customer?.firstName} {r.customer?.lastName}</span>
                  <span>·</span>
                  <span>{r.product?.name}</span>
                  <span>·</span>
                  <span>{formatDate(r.createdAt)}</span>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                {!r.isApproved && (
                  <button onClick={() => approve(r._id)} className="flex items-center gap-1 text-[10px] bg-success text-white px-2 py-1 rounded hover:opacity-90">
                    <Check size={10} /> Approve
                  </button>
                )}
                <button onClick={() => del(r._id)} className="flex items-center gap-1 text-[10px] bg-danger text-white px-2 py-1 rounded hover:opacity-90">
                  <Trash2 size={10} /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
