import { useState } from 'react';
import { useEmployees, useRoles, useStaffMutations } from '../hooks/useStaff';
import type { Employee, Role } from '../../../types/staff';
import { Link } from 'react-router-dom';
import EmployeeForm from '../components/EmployeeForm';

const ROLE_COLORS: Record<string, string> = {
  admin: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  manager: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  waiter: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  cashier: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  cook: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  'Администратор': 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  'Менеджер': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'Официант': 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  'Кассир': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'Повар': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
};

export default function StaffList() {
  const { data: employees = [], isLoading } = useEmployees();
  const { data: roles = [] } = useRoles();
  const { deactivateEmployee } = useStaffMutations();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterRole, setFilterRole] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');
  const [confirmDeactivateId, setConfirmDeactivateId] = useState<string | null>(null);

  const getRoleName = (roleId: string) => roles.find((r: Role) => r.id === roleId)?.name || roleId;

  const filtered = employees.filter((e: Employee) => {
    const roleName = e.role_name || getRoleName(e.role);
    if (filterRole && roleName !== filterRole) return false;
    if (filterActive === 'active' && !e.is_active) return false;
    if (filterActive === 'inactive' && e.is_active) return false;
    return true;
  });

  const handleDeactivate = (id: string) => {
    deactivateEmployee.mutate(id, {
      onSuccess: () => setConfirmDeactivateId(null),
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 bg-neutral-900 min-h-full">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-1">Управление персоналом</h1>
          <p className="text-neutral-400 text-sm">
            {employees.length} сотрудников · {employees.filter((e: Employee) => e.is_active).length} активных
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-teal-600 hover:bg-teal-500 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-teal-500/20 active:scale-95"
        >
          + Добавить сотрудника
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="bg-neutral-800 border border-neutral-700 text-neutral-300 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-teal-500 transition-colors"
        >
          <option value="">Все роли</option>
          {roles.map((r: Role) => (
            <option key={r.id} value={r.display_name || r.name}>{r.display_name || r.name}</option>
          ))}
        </select>

        <div className="flex bg-neutral-800 border border-neutral-700 rounded-xl overflow-hidden text-sm">
          {(['all', 'active', 'inactive'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setFilterActive(v)}
              className={`px-4 py-2 transition-colors ${
                filterActive === v
                  ? 'bg-teal-600 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {v === 'all' ? 'Все' : v === 'active' ? 'Активные' : 'Неактивные'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-neutral-800 rounded-2xl overflow-hidden border border-neutral-700 shadow-xl overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-neutral-700/50 text-neutral-300 uppercase text-xs font-bold tracking-wider">
            <tr>
              <th className="px-6 py-4">Сотрудник</th>
              <th className="px-6 py-4">Роль</th>
              <th className="px-6 py-4">Логин</th>
              <th className="px-6 py-4">Телефон</th>
              <th className="px-6 py-4">Ставка</th>
              <th className="px-6 py-4">Статус</th>
              <th className="px-6 py-4">Действия</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-700">
            {filtered.map((employee: Employee) => {
              const roleName = employee.role_name || getRoleName(employee.role);
              return (
                <tr key={employee.id} className="hover:bg-neutral-700/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 min-w-[40px] bg-teal-500/20 text-teal-400 rounded-full flex items-center justify-center font-bold text-sm">
                        {employee.first_name?.charAt(0) || ''}{employee.last_name?.charAt(0) || ''}
                      </div>
                      <div>
                        <div className="text-white font-medium whitespace-nowrap">
                          {employee.first_name} {employee.last_name}
                        </div>
                        <div className="text-neutral-500 text-xs">ID: {employee.id.slice(0, 8)}…</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${ROLE_COLORS[roleName] || 'bg-neutral-700 text-neutral-300 border-neutral-600'}`}>
                      {roleName}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-neutral-400 text-sm font-mono bg-neutral-700/50 px-2 py-0.5 rounded">
                      {(employee as any).username || '—'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-neutral-400 text-sm whitespace-nowrap">
                    {employee.phone || '—'}
                  </td>
                  <td className="px-6 py-4 text-white font-medium whitespace-nowrap">
                    {employee.hourly_rate ? `${employee.hourly_rate} ₽/ч` : '—'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${
                      employee.is_active
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${employee.is_active ? 'bg-emerald-400' : 'bg-red-400'}`} />
                      {employee.is_active ? 'Активен' : 'Неактивен'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/staff/${employee.id}`}
                        className="text-teal-500 hover:text-teal-400 font-medium text-sm transition-colors whitespace-nowrap"
                      >
                        Профиль →
                      </Link>
                      {employee.is_active && (
                        <button
                          onClick={() => setConfirmDeactivateId(employee.id)}
                          className="text-red-500/60 hover:text-red-400 text-sm transition-colors whitespace-nowrap"
                        >
                          Деактивировать
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filtered.length === 0 && !isLoading && (
          <div className="p-16 text-center">
            <div className="text-4xl mb-3">👥</div>
            <div className="text-neutral-400 font-medium">Нет сотрудников</div>
            <div className="text-neutral-600 text-sm mt-1">Измените фильтры или добавьте нового сотрудника</div>
          </div>
        )}
      </div>

      {/* Add Employee Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-neutral-800 w-full max-w-md rounded-2xl p-6 border border-neutral-700 shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-6">Новый сотрудник</h2>
            <EmployeeForm onClose={() => setIsModalOpen(false)} />
          </div>
        </div>
      )}

      {/* Confirm Deactivate Modal */}
      {confirmDeactivateId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-neutral-800 w-full max-w-sm rounded-2xl p-6 border border-red-500/20 shadow-2xl">
            <div className="text-center mb-6">
              <div className="text-4xl mb-3">⚠️</div>
              <h2 className="text-lg font-bold text-white mb-2">Деактивировать сотрудника?</h2>
              <p className="text-neutral-400 text-sm">Сотрудник потеряет доступ к системе. Действие обратимо.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDeactivateId(null)}
                className="flex-1 bg-neutral-700 hover:bg-neutral-600 text-white py-3 rounded-xl font-medium transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={() => handleDeactivate(confirmDeactivateId)}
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
