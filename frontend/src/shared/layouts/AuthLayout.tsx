import { Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

export default function AuthLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center" style={{ background: 'var(--app-bg)' }}>
        <div className="flex flex-col items-center gap-4 animate-fade-in">
          <div className="w-12 h-12 border-4 border-teal-500/30 rounded-full relative">
            <div className="w-12 h-12 border-4 border-teal-400 border-t-transparent rounded-full animate-spin absolute inset-0" />
          </div>
          <p className="text-sm" style={{ color: 'var(--app-text-muted)' }}>Загрузка...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="flex h-screen w-screen items-center justify-center relative overflow-hidden" style={{ background: 'var(--app-bg)', transition: 'background-color 0.3s ease' }}>
      {/* Animated background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-teal-500/[0.04] rounded-full blur-[100px] animate-pulse" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-violet-500/[0.04] rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/[0.02] rounded-full blur-[120px]" />
      </div>

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(var(--app-text-subtle) 1px, transparent 1px), linear-gradient(90deg, var(--app-text-subtle) 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      {/* Login card */}
      <div className="w-full max-w-[420px] mx-4 relative z-10">
        <div className="backdrop-blur-2xl rounded-3xl shadow-2xl p-8 md:p-10" style={{ background: 'var(--glass-bg)', border: '1px solid var(--color-border)' }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
