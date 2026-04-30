import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../../lib/axios';
import { formatDate } from '../../lib/formatters';
import DataTable from '../../components/ui/DataTable';
import type { ColumnDef } from '@tanstack/react-table';

interface Customer { _id: string; firstName: string; lastName: string; email: string; role: string; createdAt: string; addresses: unknown[] }

export default function Customers() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page, search],
    queryFn: () => api.get('/users', { params: { page, limit: 20, ...(search ? { search } : {}) } }).then((r) => r.data),
  });
  const customers: Customer[] = data?.data || [];
  const pagination = data?.pagination;

  const columns: ColumnDef<Customer, unknown>[] = [
    { header: 'Name', accessorKey: 'firstName', cell: ({ row }) => <Link to={`/customers/${row.original._id}`} className="text-xs font-medium text-accent hover:underline">{row.original.firstName} {row.original.lastName}</Link> },
    { header: 'Email', accessorKey: 'email', cell: ({ getValue }) => <span className="text-xs text-text-secondary">{String(getValue())}</span> },
    { header: 'Role', accessorKey: 'role', cell: ({ getValue }) => <span className="text-[10px] capitalize px-1.5 py-0.5 bg-bg border border-border rounded">{String(getValue())}</span> },
    { header: 'Joined', accessorKey: 'createdAt', cell: ({ getValue }) => <span className="text-xs text-text-secondary">{formatDate(String(getValue()))}</span> },
    { header: '', id: 'actions', cell: ({ row }) => <Link to={`/customers/${row.original._id}`} className="text-xs text-accent hover:underline">View</Link> },
  ];

  return (
    <div className="space-y-4">
      <input placeholder="Search by name or email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent w-64" />
      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <DataTable data={customers} columns={columns} loading={isLoading} />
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
