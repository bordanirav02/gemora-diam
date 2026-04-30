import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../../lib/axios';
import { formatDate, formatPrice } from '../../lib/formatters';
import toast from 'react-hot-toast';

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [newStatus, setNewStatus] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => api.get(`/orders/${id}`).then((r) => r.data.data),
  });

  const { mutate: updateStatus, isPending: updating } = useMutation({
    mutationFn: () => api.put(`/orders/${id}/status`, { status: newStatus }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['order', id] }); toast.success('Status updated'); },
    onError: () => toast.error('Failed to update status'),
  });

  const { mutate: addTracking, isPending: addingTracking } = useMutation({
    mutationFn: () => api.put(`/orders/${id}/tracking`, { trackingNumber }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['order', id] }); toast.success('Tracking added'); setTrackingNumber(''); },
  });

  if (isLoading) return <div className="text-text-secondary text-sm">Loading...</div>;
  if (!order) return <div className="text-text-secondary text-sm">Order not found</div>;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-mono text-accent text-lg">{order.orderNumber}</h2>
          <p className="text-xs text-text-secondary">{formatDate(order.createdAt)}</p>
        </div>
        <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full capitalize">{order.status}</span>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Update Status */}
        <div className="bg-surface border border-border rounded-lg p-4">
          <h3 className="font-semibold text-sm mb-3">Update Status</h3>
          <div className="flex gap-2">
            <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} className="flex-1 border border-border rounded px-2 py-1.5 text-sm focus:outline-none focus:border-accent">
              <option value="">Select status</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button onClick={() => updateStatus()} disabled={!newStatus || updating} className="bg-sidebar text-white px-3 py-1.5 rounded text-xs font-medium disabled:opacity-50">Update</button>
          </div>
        </div>

        {/* Tracking */}
        <div className="bg-surface border border-border rounded-lg p-4">
          <h3 className="font-semibold text-sm mb-3">Tracking</h3>
          <div className="flex gap-2">
            <input placeholder="Tracking number" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} className="flex-1 border border-border rounded px-2 py-1.5 text-sm focus:outline-none focus:border-accent" />
            <button onClick={() => addTracking()} disabled={!trackingNumber || addingTracking} className="bg-sidebar text-white px-3 py-1.5 rounded text-xs font-medium disabled:opacity-50">Save</button>
          </div>
          {order.trackingNumber && <p className="text-xs text-text-secondary mt-2">Current: <span className="font-mono text-text-primary">{order.trackingNumber}</span></p>}
        </div>
      </div>

      {/* Customer */}
      {order.customer && (
        <div className="bg-surface border border-border rounded-lg p-4">
          <h3 className="font-semibold text-sm mb-2">Customer</h3>
          <p className="text-sm">{order.customer.firstName} {order.customer.lastName}</p>
          <p className="text-xs text-text-secondary">{order.customer.email}</p>
        </div>
      )}

      {/* Items */}
      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <h3 className="font-semibold text-sm px-4 py-3 border-b border-border">Items</h3>
        {order.items?.map((item: { sku: string; image: string; name: string; variant?: string; quantity: number; unitPrice: number; totalPrice: number }) => (
          <div key={item.sku} className="flex gap-3 px-4 py-3 border-b border-border last:border-0">
            <img src={item.image} alt={item.name} className="w-12 h-14 object-cover border border-border" />
            <div className="flex-1">
              <p className="text-sm">{item.name}</p>
              {item.variant && <p className="text-xs text-text-secondary">{item.variant}</p>}
              <p className="text-xs text-text-secondary">Qty: {item.quantity} × {formatPrice(item.unitPrice)}</p>
            </div>
            <p className="font-mono text-sm">{formatPrice(item.totalPrice)}</p>
          </div>
        ))}
        <div className="px-4 py-3 space-y-1 text-xs text-right bg-bg">
          <div className="flex justify-between"><span className="text-text-secondary">Subtotal</span><span className="font-mono">{formatPrice(order.subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-text-secondary">Shipping</span><span className="font-mono">{order.shippingCost === 0 ? 'Free' : formatPrice(order.shippingCost)}</span></div>
          <div className="flex justify-between"><span className="text-text-secondary">Tax</span><span className="font-mono">{formatPrice(order.tax)}</span></div>
          <div className="flex justify-between font-semibold text-sm"><span>Total</span><span className="font-mono">{formatPrice(order.total)}</span></div>
        </div>
      </div>

      {/* Status history */}
      <div className="bg-surface border border-border rounded-lg p-4">
        <h3 className="font-semibold text-sm mb-3">Status History</h3>
        <div className="space-y-2">
          {order.statusHistory?.map((h: { status: string; changedAt: string; note?: string }, i: number) => (
            <div key={i} className="flex gap-3 text-xs">
              <span className="w-2 h-2 rounded-full bg-accent mt-1 shrink-0" />
              <span className="capitalize font-medium">{h.status}</span>
              <span className="text-text-secondary">{formatDate(h.changedAt)}</span>
              {h.note && <span className="text-text-secondary italic">{h.note}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
