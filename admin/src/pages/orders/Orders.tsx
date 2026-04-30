import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../../lib/axios';
import { formatDate, formatPrice } from '../../lib/formatters';
import DataTable from '../../components/ui/DataTable';
import type { ColumnDef } from '@tanstack/react-table';

const STATUSES = ['all', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800', confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-purple-100 text-purple-800', shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-green-100 text-green-800', cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-gray-100 text-gray-800',
};

interface Order { _id: string; orderNumber: string; customer?: { firstName: string; lastName: string; email: string }; total: number; status: string; paymentStatus: string; createdAt: string; items: { name: string }[] }

export default function Orders() {
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['orders', status, page, search],
    queryFn: () => api.get('/orders', { params: { ...(status !== 'all' ? { status } : {}), page, limit: 20, ...(search ? { search } : {}) } }).then((r) => r.data),
  });
  const orders: Order[] = data?.data || [];
  const pagination = data?.pagination;

  const columns: ColumnDef<Order, unknown>[] = [
    { header: 'Order', accessorKey: 'orderNumber', cell: ({ row }) => <Link to={`/orders/${row.original._id}`} className="text-accent hover:underline font-mono text-xs">{row.original.orderNumber}</Link> },
    { header: 'Customer', accessorKey: 'customer', cell: ({ row }) => row.original.customer ? <span className="text-xs">{row.original.customer.firstName} {row.original.customer.lastName}</span> : <span className="text-xs text-text-secondary">Guest</span> },
    { header: 'Items', accessorKey: 'items', cell: ({ row }) => <span className="text-xs text-text-secondary">{row.original.items.length} item{row.original.items.length > 1 ? 's' : ''}</span> },
    { header: 'Total', accessorKey: 'total', cell: ({ row }) => <span className="font-mono text-xs">{formatPrice(row.original.total)}</span> },
    { header: 'Status', accessorKey: 'status', cell: ({ row }) => <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium capitalize ${STATUS_COLOR[row.original.status] || 'bg-gray-100 text-gray-800'}`}>{row.original.status}</span> },
    { header: 'Date', accessorKey: 'createdAt', cell: ({ row }) => <span className="text-xs text-text-secondary">{formatDate(row.original.createdAt)}</span> },
    { header: '', id: 'actions', cell: ({ row }) => <Link to={`/orders/${row.original._id}`} className="text-xs text-accent hover:underline">View</Link> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input placeholder="Search order # or email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent w-64" />
      </div>
      <div className="flex gap-1 flex-wrap">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }} className={`px-3 py-1 text-xs rounded capitalize transition-colors ${status === s ? 'bg-sidebar text-white' : 'bg-surface border border-border text-text-secondary hover:border-sidebar'}`}>{s}</button>
        ))}
      </div>
      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <DataTable data={orders} columns={columns} loading={isLoading} />
      </div>
      {pagination && pagination.pages > 1 && (
        <div className="flex gap-2 justify-end">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 text-xs border border-border rounded disabled:opacity-40">Prev</button>
          <span className="text-xs text-text-secondary self-center">Page {page} of {pagination.pages}</span>
          <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="px-3 py-1 text-xs border border-border rounded disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
