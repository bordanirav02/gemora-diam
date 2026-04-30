import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../lib/axios';
import { useAdminAuthStore } from '../store/adminAuthStore';
import toast from 'react-hot-toast';

export default function Login() {
  const { login } = useAdminAuthStore();
  const navigate = useNavigate();
  const { register, handleSubmit } = useForm({ defaultValues: { email: '', password: '' } });

  const { mutate, isPending } = useMutation({
    mutationFn: (data: { email: string; password: string }) =>
      api.post('/auth/login', data).then((r) => r.data.data),
    onSuccess: (data) => {
      if (!['admin', 'superadmin'].includes(data.user.role)) {
        toast.error('Access denied. Admin account required.');
        return;
      }
      login(data.user, data.tokens.accessToken, data.tokens.refreshToken);
      navigate('/');
    },
    onError: () => toast.error('Invalid email or password'),
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm bg-surface border border-border rounded-lg p-8 shadow-sm">
        <div className="mb-8">
          <p className="font-semibold text-text-primary text-lg tracking-wide">GEMORA DIAM</p>
          <p className="text-text-secondary text-xs mt-1">Admin Panel</p>
        </div>
        <form onSubmit={handleSubmit((d) => mutate(d))} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Email</label>
            <input {...register('email')} type="email" className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent" />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">Password</label>
            <input {...register('password')} type="password" className="w-full border border-border rounded px-3 py-2 text-sm focus:outline-none focus:border-accent" />
          </div>
          <button type="submit" disabled={isPending} className="w-full bg-sidebar text-white py-2 rounded text-sm font-medium hover:bg-gray-800 transition-colors disabled:opacity-50">
            {isPending ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
