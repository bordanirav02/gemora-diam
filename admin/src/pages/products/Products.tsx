import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api from '../../lib/axios';
import { formatPrice } from '../../lib/formatters';
import type { ColumnDef } from '@tanstack/react-table';
import DataTable from '../../components/ui/DataTable';
import toast from 'react-hot-toast';

interface Product { _id: string; name: string; sku: string; category: string; price: number; stock: number; isPublished: boolean; salesCount: number; images: { url: string; alt: string; isPrimary: boolean }[] }

export default function Products() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-products', page, search, statusFilter],
    queryFn: () => api.get('/products', {
      params: { page, limit: 20, ...(search ? { search } : {}), ...(statusFilter !== 'all' ? { isPublished: statusFilter === 'published' } : {}) }
    }).then((r) => r.data),
  });
  const products: Product[] = data?.data || [];
  const pagination = data?.pagination;

  const { mutate: togglePublish } = useMutation({
    mutationFn: (p: Product) => api.put(`/products/${p._id}`, { isPublished: !p.isPublished }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-products'] }); toast.success('Product updated'); },
  });

  const columns: ColumnDef<Product, unknown>[] = [
    { header: 'Product', accessorKey: 'name', cell: ({ row }) => (
      <div className="flex items-center gap-3">
        {row.original.images?.[0] && <img src={row.original.images[0].url} alt={row.original.name} className="w-10 h-12 object-cover border border-border rounded" />}
        <div>
          <p className="text-xs font-medium">{row.original.name}</p>
          <p className="text-[10px] text-text-secondary font-mono">{row.original.sku}</p>
        </div>
      </div>
    )},
    { header: 'Category', accessorKey: 'category', cell: ({ getValue }) => <span className="text-xs capitalize text-text-secondary">{String(getValue())}</span> },
    { header: 'Price', accessorKey: 'price', cell: ({ getValue }) => <span className="font-mono text-xs">{formatPrice(Number(getValue()))}</span> },
    { header: 'Stock', accessorKey: 'stock', cell: ({ row }) => <span className={`font-mono text-xs ${row.original.stock === 0 ? 'text-danger' : row.original.stock <= 5 ? 'text-warning' : 'text-success'}`}>{row.original.stock}</span> },
    { header: 'Status', accessorKey: 'isPublished', cell: ({ row }) => (
      <button onClick={() => togglePublish(row.original)} className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${row.original.isPublished ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
        {row.original.isPublished ? 'Published' : 'Draft'}
      </button>
    )},
    { header: 'Sales', accessorKey: 'salesCount', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
    { header: '', id: 'actions', cell: ({ row }) => (
      <Link to={`/products/${row.original._id}/edit`} className="text-xs text-accent hover:underline">Edit</Link>
    )},
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <input placeholder="Search products..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="border border-border rounded px-3 py-1.5 text-sm focus:outline-none focus:border-accent w-56" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-border rounded px-2 py-1.5 text-sm focus:outline-none focus:border-accent">
            <option value="all">All</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <Link to="/products/new" className="flex items-center gap-1.5 bg-sidebar text-white px-3 py-1.5 rounded text-xs font-medium hover:bg-gray-800 transition-colors">
          <Plus size={14} /> Add Product
        </Link>
      </div>
      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <DataTable data={products} columns={columns} loading={isLoading} />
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
