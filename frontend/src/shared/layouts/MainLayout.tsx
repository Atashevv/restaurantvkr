import { Outlet, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import ShiftManager from '../../modules/staff/components/ShiftManager';
import { useState, useEffect } from 'react';

/* ============ THEME TOGGLE BUTTON ============ */
function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <button
      id="theme-toggle-btn"
      onClick={toggleTheme}
      aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      title={isDark ? 'Светлая тема' : 'Тёмная тема'}
      className="relative w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 group"
      style={{
        background: 'var(--input-bg)',
        border: '1px solid var(--color-border)',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = 'var(--color-border-hover)';
        (e.currentTarget as HTMLElement).style.background = 'var(--hover-overlay)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = 'var(--color-border)';
        (e.currentTarget as HTMLElement).style.background = 'var(--input-bg)';
      }}
    >
      {/* Sun icon */}
      <svg
        className="w-[18px] h-[18px] absolute transition-all duration-500"
        style={{
          color: isDark ? 'transparent' : '#f59e0b',
          transform: isDark ? 'rotate(-90deg) scale(0)' : 'rotate(0deg) scale(1)',
          opacity: isDark ? 0 : 1,
        }}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="5" />
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </svg>
      {/* Moon icon */}
      <svg
        className="w-4 h-4 absolute transition-all duration-500"
        style={{
          color: isDark ? '#a5b4fc' : 'transparent',
          transform: isDark ? 'rotate(0deg) scale(1)' : 'rotate(90deg) scale(0)',
          opacity: isDark ? 1 : 0,
        }}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    </button>
  );
}

export default function MainLayout() {
  const { user, isAuthenticated, isLoading, logout } = useAuthStore();
  const location = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center" style={{ background: 'var(--app-bg)' }}>
        <div className="flex flex-col items-center gap-6 animate-fade-in">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-teal-500/30 rounded-full" />
            <div className="w-16 h-16 border-4 border-teal-400 border-t-transparent rounded-full animate-spin absolute inset-0" />
          </div>
          <div className="text-center">
            <div className="text-lg font-bold bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent">
              RESTOSYSTEM
            </div>
            <p className="text-xs mt-1 tracking-wider uppercase" style={{ color: 'var(--app-text-muted)' }}>Загрузка системы...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try { await logout(); } finally { setLoggingOut(false); }
  };

  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === 'dark';

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 px-4 py-2.5 rounded-xl cursor-pointer transition-all duration-200 text-[13px] ${
      isActive
        ? `bg-gradient-to-r from-teal-500/15 to-cyan-500/10 ${isDark ? 'text-teal-300' : 'text-teal-700'} font-semibold shadow-[inset_0_0_0_1px_rgba(20,184,166,0.15)] shadow-lg shadow-teal-500/5`
        : `${isDark ? 'text-neutral-400 hover:text-neutral-200' : 'text-slate-500 hover:text-slate-800'} hover:bg-[var(--hover-overlay)]`
    }`;

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Закрываем sidebar при смене маршрута на мобильных
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const role = user?.role_code || '';
  const isAdmin = role === 'admin' || role === 'manager';
  const isWaiter = role === 'waiter' || role === 'cashier';
  const isCook = role === 'cook';

  const showPOS = isAdmin || isWaiter;
  const showMenu = isAdmin || isWaiter;
  const showKitchen = isAdmin || isCook;
  const showOrders = isAdmin;  // Таблица всех заказов для admina
  const showStaff = isAdmin;
  const showFinance = isAdmin;
  const showPayments = isAdmin || role === 'cashier';

  const isFullscreenPage = ['/pos', '/kitchen'].includes(location.pathname);

  const navSections = [
    {
      label: 'Основные',
      show: showPOS || showMenu || showKitchen,
      items: [
        { to: '/pos', icon: <IconPOS />, label: 'POS — Касса', show: showPOS },
        { to: '/menu', icon: <IconMenu />, label: 'Меню', show: showMenu },
        { to: '/kitchen', icon: <IconKitchen />, label: 'Кухня', show: showKitchen },
      ],
    },
    {
      label: 'Заказы',
      show: showOrders,
      items: [
        { to: '/kitchen', icon: <IconKitchen />, label: 'Экран кухни', show: showOrders },
        { to: '/pos', icon: <IconPOS />, label: 'Все столы', show: showOrders },
      ],
    },
    {
      label: 'Управление',
      show: showStaff,
      items: [
        { to: '/staff', icon: <IconStaff />, label: 'Персонал', show: showStaff },
      ],
    },
    {
      label: 'Финансы',
      show: showFinance || showPayments,
      items: [
        { to: '/finance', icon: <IconFinance />, label: 'Сводка', show: showFinance, end: true },
        { to: '/finance/payments', icon: <IconPayments />, label: 'Платежи', show: showPayments },
        { to: '/finance/expenses', icon: <IconExpenses />, label: 'Расходы', show: showFinance },
        { to: '/finance/pl', icon: <IconPL />, label: 'P&L Отчёт', show: showFinance },
        { to: '/finance/salary', icon: <IconSalary />, label: 'Зарплаты', show: showFinance },
      ],
    },
    {
      label: 'Аналитика',
      show: isAdmin,
      items: [
        { to: '/analytics', icon: <IconAnalytics />, label: 'Дашборд', show: isAdmin },
      ],
    },
  ];

  // Sidebar content (shared between desktop and mobile)
  const SidebarContent = () => (
    <>
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-teal-500/[0.02] to-transparent pointer-events-none" />

      {/* Logo */}
      <div className="px-6 py-6 relative flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center shadow-lg shadow-teal-500/20">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div>
            <div className="text-[15px] font-extrabold tracking-tight bg-gradient-to-r from-teal-300 to-cyan-300 bg-clip-text text-transparent">
              RESTOSYSTEM
            </div>
            <div className="text-[10px] font-medium tracking-wider" style={{ color: 'var(--app-text-muted)' }}>v2.0 PRO</div>
          </div>
        </div>
        {/* Close button (mobile only) */}
        <button
          className="md:hidden w-8 h-8 flex items-center justify-center rounded-lg"
          style={{ background: 'var(--input-bg)', color: 'var(--app-text-muted)' }}
          onClick={() => setSidebarOpen(false)}
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-5 overflow-y-auto pb-4 relative">
        {navSections.map((section) =>
          section.show ? (
            <div key={section.label}>
              <div className="px-4 mb-2 text-[10px] uppercase font-bold tracking-[0.15em]" style={{ color: 'var(--app-text-muted)' }}>
                {section.label}
              </div>
              <ul className="space-y-0.5">
                {section.items.map((item) =>
                  item.show ? (
                    <li key={item.to + item.label}>
                      <NavLink to={item.to} end={item.end} className={linkClass}>
                        <span className="w-5 h-5 flex items-center justify-center text-[15px] opacity-70 group-hover:opacity-100 transition-opacity">
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  ) : null
                )}
              </ul>
            </div>
          ) : null
        )}

        {/* Shift Manager */}
        <div>
          <div className="px-4 mb-2 text-[10px] uppercase font-bold tracking-[0.15em]" style={{ color: 'var(--app-text-muted)' }}>Смена</div>
          <ShiftManager />
        </div>
      </nav>

      {/* User Profile */}
      <div className="p-4 relative" style={{ borderTop: '1px solid var(--color-border)' }}>
        <div className="flex items-center gap-3 p-3 rounded-2xl transition-all" style={{ background: 'var(--input-bg)', border: '1px solid var(--color-border)' }}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center font-bold text-white text-sm shadow-lg shadow-teal-500/15 shrink-0">
            {user?.first_name?.[0] || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate" style={{ color: 'var(--app-text)' }}>{user?.first_name} {user?.last_name}</div>
            <div className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--app-text-muted)' }}>{user?.role}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full mt-2.5 flex items-center justify-center gap-2 p-2 rounded-xl text-xs font-medium
                     text-red-400/70 hover:text-red-400 bg-red-500/[0.04] hover:bg-red-500/[0.08]
                     border border-red-500/[0.06] hover:border-red-500/[0.15]
                     transition-all duration-200 disabled:opacity-50"
        >
          {loggingOut ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
              Выход...
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Выйти
            </>
          )}
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen font-sans antialiased overflow-hidden" style={{ background: 'var(--app-bg)', color: 'var(--app-text)', transition: 'background-color 0.3s ease, color 0.3s ease' }}>

      {/* ====== MOBILE OVERLAY ====== */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ====== SIDEBAR — Desktop (always visible) ====== */}
      <aside className="w-[272px] min-w-[272px] hidden md:flex flex-col relative z-20" style={{ borderRight: '1px solid var(--color-border)', background: 'var(--sidebar-bg)', transition: 'background-color 0.3s ease, border-color 0.3s ease' }}>
        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-teal-500/[0.02] to-transparent pointer-events-none" />
        
        <SidebarContent />
      </aside>

      {/* ====== SIDEBAR — Mobile (slide-in drawer) ====== */}
      <aside
        className={`fixed top-0 left-0 h-full w-[280px] flex flex-col z-40 md:hidden transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ background: 'var(--sidebar-bg)', borderRight: '1px solid var(--color-border)' }}
      >
        <SidebarContent />
      </aside>

      {/* ====== MAIN CONTENT ====== */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header
          className="h-14 flex items-center justify-between px-6 backdrop-blur-xl shrink-0 z-10 relative"
          style={{
            borderBottom: '1px solid var(--color-border)',
            background: 'var(--header-bg)',
            transition: 'background-color 0.3s ease, border-color 0.3s ease',
          }}
        >
          <div className="flex items-center gap-3">
            {/* Hamburger — Mobile only */}
            <button
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl transition-all"
              style={{ background: 'var(--input-bg)', border: '1px solid var(--color-border)', color: 'var(--app-text-muted)' }}
              onClick={() => setSidebarOpen(true)}
              aria-label="Открыть меню"
            >
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-sm font-semibold tracking-wide" style={{ color: 'var(--app-text-muted)' }}>
              {getPageTitle(location.pathname)}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            {/* Search */}
            <div
              className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs w-48 transition-all cursor-pointer"
              style={{
                background: 'var(--input-bg)',
                border: '1px solid var(--input-border)',
                color: 'var(--app-text-muted)',
              }}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>Поиск...</span>
              <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded font-mono" style={{ background: 'var(--input-bg)' }}>⌘K</span>
            </div>
            
            {/* Theme toggle */}
            <ThemeToggle />

            {/* Notifications */}
            <button
              className="relative w-9 h-9 rounded-xl flex items-center justify-center transition-all group"
              style={{
                background: 'var(--input-bg)',
                border: '1px solid var(--color-border)',
              }}
            >
              <svg className="w-4 h-4 transition-colors" style={{ color: 'var(--app-text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-teal-400 rounded-full animate-pulse" style={{ border: '2px solid var(--sidebar-bg)' }} />
            </button>

            {/* User avatar */}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400/80 to-cyan-500/80 flex items-center justify-center text-xs font-bold text-white cursor-pointer hover:shadow-lg hover:shadow-teal-500/20 transition-all">
              {user?.first_name?.[0] || 'U'}
            </div>
          </div>
        </header>

        {/* Content area */}
        <div className="flex-1 overflow-auto mesh-bg">
          {isFullscreenPage ? (
            <Outlet />
          ) : (
            <div className="p-6 lg:p-8 animate-fade-in">
              <div className="max-w-7xl mx-auto">
                <Outlet />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// ============ PAGE TITLES ============
function getPageTitle(path: string): string {
  const titles: Record<string, string> = {
    '/pos': 'POS — Касса',
    '/menu': 'Управление меню',
    '/kitchen': 'Кухонный экран',
    '/staff': 'Персонал',
    '/finance': 'Финансы',
    '/finance/payments': 'Платежи',
    '/finance/expenses': 'Расходы',
    '/finance/pl': 'Отчёт P&L',
    '/finance/salary': 'Зарплаты',
    '/analytics': 'Аналитика',
  };
  return titles[path] || 'Панель управления';
}

// ============ SVG ICONS ============
const IconPOS = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" />
  </svg>
);
const IconMenu = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);
const IconKitchen = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" /><path d="M12 6v6l4 2" />
  </svg>
);
const IconStaff = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
  </svg>
);
const IconFinance = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
  </svg>
);
const IconPayments = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <rect x="1" y="4" width="22" height="16" rx="2" /><path d="M1 10h22" />
  </svg>
);
const IconExpenses = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M23 6l-9.5 9.5-5-5L1 18" /><path d="M17 6h6v6" />
  </svg>
);
const IconPL = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M18 20V10M12 20V4M6 20v-6" />
  </svg>
);
const IconSalary = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <rect x="1" y="3" width="15" height="13" rx="2" /><path d="M16 8h2a2 2 0 012 2v9a2 2 0 01-2 2H7" /><circle cx="8.5" cy="9.5" r="2" />
  </svg>
);
const IconAnalytics = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M21 12a9 9 0 11-6.219-8.56" /><path d="M21 3v9h-9" />
  </svg>
);
