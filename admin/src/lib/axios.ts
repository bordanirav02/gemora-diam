import axios from 'axios';
import { useAdminAuthStore } from '../store/adminAuthStore';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = useAdminAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const original = error.config;
    if (error.response?.status !== 401 || original._retry) return Promise.reject(error);
    original._retry = true;

    if (!refreshPromise) {
      const rt = useAdminAuthStore.getState().refreshToken;
      if (!rt) { useAdminAuthStore.getState().logout(); return Promise.reject(error); }
      refreshPromise = axios
        .post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'}/auth/refresh`, { refreshToken: rt })
        .then((r) => { const t: string = r.data.data.accessToken; useAdminAuthStore.getState().setAccessToken(t); return t; })
        .catch(() => { useAdminAuthStore.getState().logout(); return null; })
        .finally(() => { refreshPromise = null; });
    }

    const newToken = await refreshPromise;
    if (!newToken) return Promise.reject(error);
    original.headers.Authorization = `Bearer ${newToken}`;
    return api(original);
  },
);

export default api;
