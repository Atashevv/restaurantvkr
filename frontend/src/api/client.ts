import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api/v1' : 'http://localhost:8000/api/v1'),
  withCredentials: true,
});

// Автоматический refresh при 401 (только для не-auth эндпоинтов)
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;
    const url: string = originalRequest?.url || '';

    // Не делаем retry для auth эндпоинтов — иначе бесконечный цикл
    const isAuthEndpoint =
      url.includes('/auth/login/') ||
      url.includes('/auth/refresh/') ||
      url.includes('/auth/logout/');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        await api.post('/auth/refresh/');
        return api(originalRequest);
      } catch {
        // Refresh failed — пользователь не авторизован
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
