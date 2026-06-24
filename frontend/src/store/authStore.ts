import { create } from 'zustand';
import api from '../api/client';

interface User {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  role?: string;
  role_code?: string;
  employee_id?: string;
  employee?: {
    id: string;
    role_name: string;
  };
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: Record<string, string>) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}



export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  login: async (credentials) => {
    // Force vite cache invalidation
    const res = await api.post('/auth/login/', credentials);
    set({
      isAuthenticated: true,
      user: res.data.user ?? null,
    });
  },

  logout: async () => {
    try {
      await api.post('/auth/logout/');
    } catch {
      // игнорируем ошибку если бэкенд недоступен
    } finally {
      set({ user: null, isAuthenticated: false });
    }
  },

  checkAuth: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get('/staff/me/');
      set({ isAuthenticated: true, user: res.data });
    } catch {
      set({ isAuthenticated: false, user: null });
    } finally {
      set({ isLoading: false });
    }
  },
}));
