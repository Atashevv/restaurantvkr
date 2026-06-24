import { useShiftMutations, useShifts } from '../hooks/useStaff';
import { useAuthStore } from '../../../store/authStore';
import { useMemo, useState, useEffect } from 'react';

export default function ShiftManager() {
  const { user } = useAuthStore();

  // Используем employee_id из authStore (заполняется при логине/me)
  const employeeId = user?.employee_id;

  const { data: shifts = [], isLoading } = useShifts(
    employeeId ? { employee: employeeId } : undefined
  );
  const { startShift, endShift } = useShiftMutations();

  const activeShift = useMemo(() => shifts.find((s) => !s.end_time), [shifts]);

  // Live-обновление продолжительности каждые 30 секунд
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!activeShift) return;
    const timer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, [activeShift]);

  const durationStr = useMemo(() => {
    if (!activeShift) return null;
    // tick используется для принудительного пересчёта
    void tick;
    const start = new Date(activeShift.start_time);
    const diffMs = Date.now() - start.getTime();
    const hours = Math.floor(diffMs / 3600000);
    const minutes = Math.floor((diffMs % 3600000) / 60000);
    return `${hours}ч ${minutes}мин`;
  }, [activeShift, tick]);

  if (!user) return null;

  return (
    <div className="rounded-2xl p-5 shadow-xl relative overflow-hidden" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', transition: 'background-color 0.3s ease' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold" style={{ color: 'var(--app-text)' }}>Рабочая смена</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--app-text-muted)' }}>
            {user.first_name} {user.last_name}
          </p>
        </div>
        <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
          activeShift
            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
            : 'bg-neutral-700/50 text-neutral-400 border-neutral-700'
        }`}>
          {activeShift ? '● Открыта' : '○ Закрыта'}
        </div>
      </div>

      {activeShift ? (
        <div className="space-y-3">
          <div className="p-3 rounded-xl" style={{ background: 'var(--input-bg)', border: '1px solid var(--color-border)' }}>
            <div className="text-[10px] uppercase font-bold mb-0.5" style={{ color: 'var(--app-text-muted)' }}>Начало</div>
            <div className="font-mono text-sm" style={{ color: 'var(--app-text)' }}>
              {new Date(activeShift.start_time).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
            </div>
            {durationStr && (
              <>
                <div className="text-[10px] uppercase font-bold mt-2 mb-0.5" style={{ color: 'var(--app-text-muted)' }}>Идёт</div>
                <div className="text-teal-400 font-mono font-bold text-sm">{durationStr}</div>
              </>
            )}
          </div>
          <button
            onClick={() => endShift.mutate()}
            disabled={endShift.isPending}
            className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-red-500/20 disabled:opacity-50 text-xs"
          >
            {endShift.isPending ? 'Завершение…' : '■ Завершить смену'}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="p-3 rounded-xl text-center text-xs" style={{ background: 'var(--input-bg)', border: '1px solid var(--color-border)', color: 'var(--app-text-muted)' }}>
            Смена ещё не начата
          </div>
          <button
            onClick={() => startShift.mutate()}
            disabled={startShift.isPending}
            className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-teal-500/20 disabled:opacity-50 text-xs"
          >
            {startShift.isPending ? 'Открытие…' : '▶ Начать смену'}
          </button>
        </div>
      )}

      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 backdrop-blur-[2px] flex items-center justify-center rounded-2xl" style={{ background: 'var(--glass-bg)' }}>
          <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
