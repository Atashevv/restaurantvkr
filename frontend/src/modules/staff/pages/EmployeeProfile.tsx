import { useParams, useNavigate } from 'react-router-dom';
import { useEmployee, useEmployeeKPI, useStaffMutations } from '../hooks/useStaff';
import { useState } from 'react';
import EmployeeForm from '../components/EmployeeForm';

function KPICard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="bg-neutral-900/60 border border-neutral-700 rounded-xl p-4 flex flex-col gap-1">
      <div className="text-xl">{icon}</div>
      <div className="text-2xl font-bold text-white mt-1">{value}</div>
      <div className="text-xs text-neutral-500 uppercase tracking-wider font-semibold">{label}</div>
    </div>
  );
}

export default function EmployeeProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: employee, isLoading, error } = useEmployee(id);
  const { data: kpi, isLoading: kpiLoading } = useEmployeeKPI(id);
  const { deactivateEmployee, updateEmployee } = useStaffMutations();
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  const handleDeactivate = () => {
    if (!id) return;
    deactivateEmployee.mutate(id, {
      onSuccess: () => navigate('/staff'),
    });
  };

  const handleReactivate = () => {
    if (!id) return;
    updateEmployee.mutate(
      { id, data: { is_active: true } },
      { onSuccess: () => setConfirmDeactivate(false) }
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="p-6 text-center">
        <div className="text-4xl mb-3">❌</div>
        <div className="text-red-400 font-medium">Сотрудник не найден</div>
        <button
          onClick={() => navigate('/staff')}
          className="mt-4 text-teal-500 hover:text-teal-400 text-sm"
        >
          ← Вернуться к списку
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 bg-neutral-900 min-h-full">
      {/* Nav */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/staff')}
            className="p-2 hover:bg-neutral-800 rounded-lg text-neutral-400 hover:text-neutral-200 transition-colors"
          >
            ← Назад
          </button>
          <h1 className="text-3xl font-bold text-white">Профиль сотрудника</h1>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setIsEditing(true)}
            className="bg-neutral-700 hover:bg-neutral-600 text-white px-5 py-2.5 rounded-xl font-medium transition-all"
          >
            ✏️ Редактировать
          </button>
          {employee.is_active ? (
            <button
              onClick={() => setConfirmDeactivate(true)}
              className="bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/20 px-5 py-2.5 rounded-xl font-medium transition-all"
            >
              Деактивировать
            </button>
          ) : (
            <button
              onClick={handleReactivate}
              disabled={updateEmployee.isPending}
              className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/20 px-5 py-2.5 rounded-xl font-medium transition-all disabled:opacity-50"
            >
              {updateEmployee.isPending ? '...' : 'Активировать'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info Card */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-neutral-800 rounded-2xl p-6 border border-neutral-700 shadow-xl">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-24 h-24 bg-teal-500/20 text-teal-400 rounded-full flex items-center justify-center text-3xl font-bold mb-4 ring-4 ring-teal-500/10">
                {employee.first_name?.charAt(0) || ''}{employee.last_name?.charAt(0) || ''}
              </div>
              <h2 className="text-xl font-bold text-white">{employee.first_name} {employee.last_name}</h2>
              <div className="text-teal-400 font-semibold text-sm mt-1">{employee.role_name}</div>
              <span className={`mt-3 px-3 py-1 rounded-full text-xs font-bold border ${
                employee.is_active
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-red-500/10 text-red-400 border-red-500/20'
              }`}>
                {employee.is_active ? '● Активен' : '● Неактивен'}
              </span>
            </div>

            <div className="space-y-3 pt-4 border-t border-neutral-700 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-500">Телефон:</span>
                <span className="text-white">{employee.phone || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Ставка:</span>
                <span className="text-white">{employee.hourly_rate ? `${employee.hourly_rate} ₽/ч` : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-500">Дата приёма:</span>
                <span className="text-white">{new Date(employee.created_at).toLocaleDateString('ru-RU')}</span>
              </div>
              {id && <div className="flex justify-between">
                <span className="text-neutral-500">ID:</span>
                <span className="text-neutral-400 font-mono text-xs">{id.slice(0, 8)}…</span>
              </div>}
            </div>
          </div>

          {/* KPI Block */}
          <div className="bg-neutral-800 rounded-2xl p-5 border border-neutral-700 shadow-xl">
            <h3 className="text-sm font-bold text-neutral-300 uppercase tracking-wider mb-4">📊 KPI</h3>
            {kpiLoading ? (
              <div className="flex justify-center py-4">
                <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : kpi ? (
              <div className="grid grid-cols-2 gap-3">
                <KPICard label="Заказов" value={String(kpi.total_orders)} icon="🧾" />
                <KPICard label="Выручка" value={`${Number(kpi.total_revenue).toLocaleString('ru-RU')} ₽`} icon="💰" />
                <KPICard label="Сред. чек" value={`${Number(kpi.avg_check).toFixed(0)} ₽`} icon="📈" />
                <KPICard label="Чаевые" value={`${Number(kpi.total_tips).toLocaleString('ru-RU')} ₽`} icon="🤑" />
                <KPICard label="Часов" value={`${Number(kpi.hours_worked).toFixed(1)} ч`} icon="⏱️" />
                <KPICard label="₽ / час" value={`${Number(kpi.revenue_per_hour).toFixed(0)} ₽`} icon="⚡" />
              </div>
            ) : (
              <div className="text-neutral-500 text-center text-sm py-4">Нет данных</div>
            )}
          </div>
        </div>

        {/* Shifts Table */}
        <div className="lg:col-span-2">
          <div className="bg-neutral-800 rounded-2xl border border-neutral-700 shadow-xl overflow-hidden">
            <div className="p-6 border-b border-neutral-700">
              <h3 className="text-lg font-bold text-white">История смен</h3>
              <p className="text-neutral-500 text-sm mt-1">
                {employee.shifts?.length || 0} смен · {
                  employee.shifts?.reduce((acc, s) => acc + Number(s.hours_worked || 0), 0).toFixed(1)
                } ч всего
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-neutral-700/50 text-neutral-400 text-xs font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Дата</th>
                    <th className="px-6 py-4">Начало</th>
                    <th className="px-6 py-4">Конец</th>
                    <th className="px-6 py-4">Часы</th>
                    <th className="px-6 py-4">Заработано</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-700">
                  {employee.shifts?.map((shift) => {
                    const earned = shift.hours_worked && employee.hourly_rate
                      ? (shift.hours_worked * Number(employee.hourly_rate)).toFixed(0)
                      : null;
                    return (
                      <tr key={shift.id} className="text-neutral-300 text-sm hover:bg-neutral-700/20 transition-colors">
                        <td className="px-6 py-4">{new Date(shift.start_time).toLocaleDateString('ru-RU')}</td>
                        <td className="px-6 py-4 font-mono">{new Date(shift.start_time).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="px-6 py-4 font-mono">
                          {shift.end_time
                            ? new Date(shift.end_time).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
                            : <span className="text-emerald-400 font-semibold">В процессе</span>
                          }
                        </td>
                        <td className="px-6 py-4 text-white font-medium">
                          {shift.hours_worked ? `${Number(shift.hours_worked).toFixed(1)} ч` : '—'}
                        </td>
                        <td className="px-6 py-4 text-teal-400 font-medium">
                          {earned ? `${earned} ₽` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                  {(!employee.shifts || employee.shifts.length === 0) && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">
                        <div className="text-3xl mb-2">📅</div>
                        Смен пока не зафиксировано
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-neutral-800 w-full max-w-md rounded-2xl p-6 border border-neutral-700 shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-6">Редактировать сотрудника</h2>
            <EmployeeForm employee={employee} onClose={() => setIsEditing(false)} />
          </div>
        </div>
      )}

      {/* Confirm Deactivate Modal */}
      {confirmDeactivate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-neutral-800 w-full max-w-sm rounded-2xl p-6 border border-red-500/20 shadow-2xl">
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">⚠️</div>
              <h2 className="text-lg font-bold text-white mb-2">Деактивировать сотрудника?</h2>
              <p className="text-neutral-400 text-sm">
                {employee.first_name} {employee.last_name} потеряет доступ к системе.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDeactivate(false)}
                className="flex-1 bg-neutral-700 hover:bg-neutral-600 text-white py-3 rounded-xl font-medium transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={handleDeactivate}
                disabled={deactivateEmployee.isPending}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white py-3 rounded-xl font-medium transition-all disabled:opacity-50"
              >
                {deactivateEmployee.isPending ? 'Деактивация...' : 'Деактивировать'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
