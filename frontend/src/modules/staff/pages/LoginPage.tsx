import { useState } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await login({ username, password });
      // Читаем пользователя из store после успешного login
      const user = useAuthStore.getState().user;
      const role = user?.role_code;
      if (role === 'cook') {
        navigate('/kitchen', { replace: true });
      } else if (role === 'waiter' || role === 'cashier') {
        navigate('/pos', { replace: true });
      } else {
        // admin, manager и все остальные
        navigate('/pos', { replace: true });
      }
    } catch (err: unknown) {
      console.error('[Login] Error:', err);
      const axiosErr = err as {
        response?: { status?: number; data?: { detail?: string; non_field_errors?: string[] } };
        message?: string;
      };
      // Ошибки навигации не показываем как "неверный пароль"
      if (axiosErr?.response) {
        const detail = axiosErr.response.data?.detail;
        const nonField = axiosErr.response.data?.non_field_errors?.[0];
        const status = axiosErr.response.status;
        if (status === 401 || status === 400) {
          setError(detail || nonField || 'Неверный логин или пароль.');
        } else {
          setError(`Ошибка сервера (${status}). Попробуйте позже.`);
        }
      } else if (axiosErr?.message) {
        setError(`Ошибка сети: ${axiosErr.message}`);
      } else {
        setError('Неизвестная ошибка. Попробуйте ещё раз.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in-up space-y-8">
      {/* Logo */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 shadow-2xl shadow-teal-500/25 mb-2 animate-float">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
        </div>
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: 'var(--app-text-heading)' }}>
            Вход в систему
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--app-text-muted)' }}>Введите данные учётной записи</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="flex items-center gap-3 bg-red-500/8 border border-red-500/15 text-red-400 text-sm p-4 rounded-2xl animate-scale-in">
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold ml-1" style={{ color: 'var(--app-text-muted)' }}>Логин</label>
          <div className="relative group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-teal-400 transition-colors" style={{ color: 'var(--app-text-muted)' }}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <input
              type="text" required autoComplete="username"
              value={username} onChange={(e) => setUsername(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-xl pl-11 pr-4 py-3.5 text-sm
                         focus:outline-none focus:border-teal-500/40 focus:shadow-[0_0_0_3px_rgba(20,184,166,0.08)]
                         transition-all duration-200 disabled:opacity-50"
              style={{
                background: 'var(--input-bg)',
                border: '1px solid var(--input-border)',
                color: 'var(--app-text)',
              }}
              placeholder="Введите логин"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold ml-1" style={{ color: 'var(--app-text-muted)' }}>Пароль</label>
          <div className="relative group">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-teal-400 transition-colors" style={{ color: 'var(--app-text-muted)' }}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <input
              type={showPassword ? 'text' : 'password'} required autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              className="w-full rounded-xl pl-11 pr-12 py-3.5 text-sm
                         focus:outline-none focus:border-teal-500/40 focus:shadow-[0_0_0_3px_rgba(20,184,166,0.08)]
                         transition-all duration-200 disabled:opacity-50"
              style={{
                background: 'var(--input-bg)',
                border: '1px solid var(--input-border)',
                color: 'var(--app-text)',
              }}
              placeholder="••••••••"
            />
            <button type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 hover:opacity-70 transition-opacity"
              style={{ color: 'var(--app-text-muted)' }}
            >
              {showPassword ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <button
          type="submit" disabled={isSubmitting}
          className="w-full relative overflow-hidden bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400
                     text-white font-bold py-4 rounded-xl text-sm tracking-wide
                     shadow-xl shadow-teal-500/20 hover:shadow-teal-500/30
                     transition-all duration-300 active:scale-[0.98] mt-2
                     disabled:opacity-60 disabled:cursor-not-allowed
                     flex items-center justify-center gap-3 group"
        >
          {isSubmitting ? (
            <>
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              <span>Вход...</span>
            </>
          ) : (
            <>
              <span>Войти в систему</span>
              <svg className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </>
          )}
        </button>
      </form>

      <div className="pt-6" style={{ borderTop: '1px solid var(--color-border)' }}>
        <div className="text-[10px] font-medium tracking-wider text-center uppercase" style={{ color: 'var(--app-text-muted)' }}>
          RestSystem v2.0 Professional
        </div>
      </div>
    </div>
  );
}
