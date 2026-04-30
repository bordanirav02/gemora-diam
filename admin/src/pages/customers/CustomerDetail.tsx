import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/axios';
import { formatDate, formatPrice } from '../../lib/formatters';

export default function CustomerDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => api.get(`/users/${id}`).then((r) => r.data.data),
  });
  const { data: orders } = useQuery({
    queryKey: ['customer-orders', id],
    queryFn: () => api.get('/orders', { params: { customer: id, limit: 10 } }).then((r) => r.data.data),
    enabled: !!id,
  });

  if (isLoading) return <div className="text-text-secondary text-sm">Loading...</div>;
  if (!customer) return <div className="text-text-secondary text-sm">Customer not found</div>;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-surface border border-border rounded-lg p-5">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center text-white font-semibold">{customer.firstName?.[0]}</div>
          <div>
            <p className="font-semibold">{customer.firstName} {customer.lastName}</p>
            <p className="text-xs text-text-secondary">{customer.email}</p>
            <p className="text-[10px] capitalize text-text-secondary mt-0.5">{customer.role} · Joined {formatDate(customer.createdAt)}</p>
          </div>
        </div>
      </div>

      {orders && orders.length > 0 && (
        <div className="bg-surface border border-border rounded-lg overflow-hidden">
          <h3 className="font-semibold text-sm px-4 py-3 border-b border-border">Order History</h3>
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border bg-bg"><th className="px-4 py-2 text-left text-text-secondary font-medium">Order</th><th className="px-4 py-2 text-left text-text-secondary font-medium">Status</th><th className="px-4 py-2 text-left text-text-secondary font-medium">Date</th><th className="px-4 py-2 text-right text-text-secondary font-medium">Total</th></tr></thead>
            <tbody className="divide-y divide-border">
              {orders.map((o: { _id: string; orderNumber: string; status: string; createdAt: string; total: number }) => (
                <tr key={o._id}>
                  <td className="px-4 py-2 font-mono text-accent">{o.orderNumber}</td>
                  <td className="px-4 py-2 capitalize text-text-secondary">{o.status}</td>
                  <td className="px-4 py-2 text-text-secondary">{formatDate(o.createdAt)}</td>
                  <td className="px-4 py-2 text-right font-mono">{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
