import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

/**
 * Компонент-редиректор для главной страницы (/).
 * Перенаправляет пользователя на соответствующий его роли стартовый экран.
 */
export default function RoleHome() {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const role = user?.role_code;

  if (role === 'cook') {
    return <Navigate to="/kitchen" replace />;
  }

  // Админ и менеджер — на POS (касса/заказы), с доступом ко всем разделам через sidebar
  if (role === 'admin' || role === 'manager') {
    return <Navigate to="/pos" replace />;
  }

  // Официанты и кассиры — на кассу
  return <Navigate to="/pos" replace />;
}

