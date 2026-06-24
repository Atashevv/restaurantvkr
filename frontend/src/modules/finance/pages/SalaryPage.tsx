import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi, type SalaryReport } from '../api/finance';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts';

const ROLE_COLORS: Record<string, string> = {
  'Администратор': '#14b8a6',
  'Менеджер': '#6366f1',
  'Официант': '#f59e0b',
  'Кассир': '#3b82f6',
  'Повар': '#ef4444',
};

function formatMoney(v: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
}

function formatHours(h: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(h);
}

function getDefaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export default function SalaryPage() {
  const [range, setRange] = useState(getDefaultRange);

  const { data: report, isLoading } = useQuery<SalaryReport>({
    queryKey: ['salaryReport', range.from, range.to],
    queryFn: () => financeApi.getSalary(range.from, range.to),
  });

  const employees = report?.employees || [];
  const totalSalary = report?.total_salary || 0;
  const totalHours = employees.reduce((acc, e) => acc + e.total_hours, 0);
  const totalShifts = employees.reduce((acc, e) => acc + e.shift_count, 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-purple-500">
            Зарплаты
          </h1>
          <p className="text-neutral-500 text-sm mt-1">Расчёт зарплат из смен: часы × ставка</p>
        </div>
        <div className="flex gap-3 items-center">
          <input
            type="date"
            value={range.from}
            onChange={(e) => setRange((p) => ({ ...p, from: e.target.value }))}
            className="bg-neutral-800 border border-neutral-700 text-neutral-200 text-sm rounded-xl px-3 py-2 focus:ring-teal-500 focus:border-teal-500"
          />
          <span className="text-neutral-600">→</span>
          <input
            type="date"
            value={range.to}
            onChange={(e) => setRange((p) => ({ ...p, to: e.target.value }))}
            className="bg-neutral-800 border border-neutral-700 text-neutral-200 text-sm rounded-xl px-3 py-2 focus:ring-teal-500 focus:border-teal-500"
          />
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">💰</span>
            <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Итого зарплаты</span>
          </div>
          <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-purple-500">
            {formatMoney(totalSalary)} ₽
          </div>
        </div>
        <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">⏱️</span>
            <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Всего часов</span>
          </div>
          <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-500">
            {formatHours(totalHours)} ч
          </div>
        </div>
        <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">📋</span>
            <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Всего смен</span>
          </div>
          <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
            {totalShifts}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-neutral-800/50 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Chart */}
          {employees.length > 0 && (
            <div className="bg-neutral-800/30 border border-neutral-700/50 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-4">Зарплаты по сотрудникам</h3>
              <ResponsiveContainer width="100%" height={Math.max(200, employees.length * 50)}>
                <BarChart data={employees} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#888' }} />
                  <YAxis
                    type="category"
                    dataKey="employee_name"
                    tick={{ fontSize: 12, fill: '#aaa' }}
                    width={140}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#1a1a1a', border: '1px solid #333',
                      borderRadius: '12px', color: '#fff', fontSize: '13px',
                    }}
                    formatter={(value: any) => [`${formatMoney(value)} ₽`, 'Зарплата']}
                  />
                  <Bar dataKey="salary" radius={[0, 6, 6, 0]}>
                    {employees.map((emp, i) => (
                      <Cell key={i} fill={ROLE_COLORS[emp.role] || '#6b7280'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Table */}
          {employees.length === 0 ? (
            <div className="text-center py-16 text-neutral-600">
              <div className="text-4xl mb-3">🕐</div>
              <p className="text-sm">Нет закрытых смен за выбранный период</p>
              <p className="text-xs text-neutral-700 mt-1">Зарплата рассчитывается из закрытых смен сотрудников</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-neutral-800">
                    <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Сотрудник</th>
                    <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Роль</th>
                    <th className="text-right text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Ставка/ч</th>
                    <th className="text-right text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Смен</th>
                    <th className="text-right text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Часы</th>
                    <th className="text-right text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Зарплата</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => {
                    const pct = totalSalary > 0 ? ((emp.salary / totalSalary) * 100).toFixed(1) : '0';
                    return (
                      <tr
                        key={emp.employee_id}
                        className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                              style={{ background: ROLE_COLORS[emp.role] || '#6b7280' }}
                            >
                              {emp.employee_name.charAt(0)}
                            </div>
                            <span className="text-sm font-medium text-neutral-200">{emp.employee_name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className="text-xs font-bold px-2 py-1 rounded-lg border"
                            style={{
                              color: ROLE_COLORS[emp.role] || '#888',
                              borderColor: (ROLE_COLORS[emp.role] || '#888') + '30',
                              backgroundColor: (ROLE_COLORS[emp.role] || '#888') + '15',
                            }}
                          >
                            {emp.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-sm text-neutral-400 font-mono">
                          {formatMoney(emp.hourly_rate)} ₽
                        </td>
                        <td className="py-3 px-4 text-right text-sm text-neutral-400">
                          {emp.shift_count}
                        </td>
                        <td className="py-3 px-4 text-right text-sm text-neutral-300 font-mono">
                          {formatHours(emp.total_hours)} ч
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-xs text-neutral-500">{pct}%</span>
                            <span className="text-sm font-bold text-violet-400">{formatMoney(emp.salary)} ₽</span>
                          </div>
                          {/* Mini progress bar */}
                          <div className="mt-1 h-1 bg-neutral-800 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-neutral-700">
                    <td colSpan={3} className="py-4 px-4 text-sm font-bold text-neutral-400">ИТОГО</td>
                    <td className="py-4 px-4 text-right text-sm font-bold text-neutral-300">{totalShifts}</td>
                    <td className="py-4 px-4 text-right text-sm font-bold text-neutral-300 font-mono">{formatHours(totalHours)} ч</td>
                    <td className="py-4 px-4 text-right text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-purple-500">
                      {formatMoney(totalSalary)} ₽
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
