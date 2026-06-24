import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

/**
 * Обертка для защиты маршрутов по ролям.
 * Если пользователь не авторизован - редирект на /login.
 * Если роль не подходит - редирект на главную (или страницу по умолчанию для роли).
 */
export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center" style={{ background: 'var(--app-bg)' }}>
        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user?.role_code && !allowedRoles.includes(user.role_code)) {
    // Если роль не подходит, отправляем на главную
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
