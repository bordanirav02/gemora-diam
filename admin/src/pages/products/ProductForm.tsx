import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { createProductSchema, CreateProductInput } from '@gemora/shared';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

const CATEGORIES = ['rings', 'necklaces', 'earrings', 'bracelets', 'watches', 'sets'];

export default function ProductForm() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: product } = useQuery({
    queryKey: ['product-edit', id],
    queryFn: () => api.get(`/products/sku/${id}`).then((r) => r.data.data),
    enabled: isEdit,
  });

  const { register, handleSubmit, formState: { errors } } = useForm<CreateProductInput>({
    resolver: zodResolver(createProductSchema),
    defaultValues: product || {},
  });

  const { mutate, isPending } = useMutation({
    mutationFn: (data: CreateProductInput) =>
      isEdit ? api.put(`/products/${id}`, data) : api.post('/products', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/products');
    },
    onError: (e: { response?: { data?: { message?: string } } }) => toast.error(e.response?.data?.message || 'Failed to save'),
  });

  function field(label: string, name: keyof CreateProductInput, type = 'text', required = false) {
    return (
      <div key={name}>
        <label className="block text-xs font-medium text-text-secondary mb-1">{label}{required && ' *'}</label>
        <input type={type} {...register(name as Parameters<typeof register>[0])} className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent ${(errors as Record<string, { message?: string }>)[name as string] ? 'border-danger' : 'border-border'}`} />
        {(errors as Record<string, { message?: string }>)[name as string] && <p className="text-[10px] text-danger mt-0.5">{(errors as Record<string, { message?: string }>)[name as string]?.message}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit((d) => mutate(d))} className="max-w-3xl space-y-6">
      <div className="grid grid-cols-2 gap-4">
        {field('Product Name', 'name', 'text', true)}
        {field('SKU', 'sku', 'text', true)}
        {field('Brand', 'brand', 'text', true)}
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">Category *</label>
          <select {...register('category')} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        {field('Price', 'price', 'number', true)}
        {field('Compare-At Price', 'compareAtPrice', 'number')}
        {field('Cost Price', 'costPrice', 'number')}
        {field('Stock', 'stock', 'number', true)}
      </div>

      <div>
        <label className="block text-xs font-medium text-text-secondary mb-1">Short Description *</label>
        <input {...register('shortDescription')} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent" />
      </div>

      <div>
        <label className="block text-xs font-medium text-text-secondary mb-1">Description *</label>
        <textarea {...register('description')} rows={5} className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent resize-none" />
      </div>

      <div className="flex items-center gap-6">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('isPublished')} className="accent-accent" /> Published</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('isFeatured')} className="accent-accent" /> Featured</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('isNewArrival')} className="accent-accent" /> New Arrival</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('isBestSeller')} className="accent-accent" /> Best Seller</label>
      </div>

      <div className="flex gap-3 border-t border-border pt-4">
        <button type="submit" disabled={isPending} className="bg-sidebar text-white px-5 py-2 rounded text-sm font-medium hover:bg-gray-800 disabled:opacity-50">
          {isPending ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
        </button>
        <button type="button" onClick={() => navigate('/products')} className="border border-border px-5 py-2 rounded text-sm hover:bg-bg transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
}
