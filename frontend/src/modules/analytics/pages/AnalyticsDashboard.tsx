import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../api/analytics';
import type { SalesResponse, ABCResponse, TopItemsResponse, HourlyResponse, StaffKPIResponse } from '../api/analytics';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend,
} from 'recharts';

const fmt = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 0 });

export default function AnalyticsDashboard() {
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);

  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo.toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(today.toISOString().split('T')[0]);
  const [groupBy, setGroupBy] = useState<'day' | 'week' | 'month'>('day');
  const [tab, setTab] = useState<'overview' | 'abc' | 'hourly' | 'staff'>('overview');

  const { data: sales, isLoading: salesLoading } = useQuery({
    queryKey: ['analytics-sales', dateFrom, dateTo, groupBy],
    queryFn: () => analyticsApi.getSales(dateFrom, dateTo, groupBy),
  });

  const { data: topItems } = useQuery({
    queryKey: ['analytics-top', dateFrom, dateTo],
    queryFn: () => analyticsApi.getTopItems(dateFrom, dateTo, 10),
  });

  const { data: abc } = useQuery({
    queryKey: ['analytics-abc', dateFrom, dateTo],
    queryFn: () => analyticsApi.getABC(dateFrom, dateTo),
    enabled: tab === 'abc',
  });

  const { data: hourly } = useQuery({
    queryKey: ['analytics-hourly', dateFrom, dateTo],
    queryFn: () => analyticsApi.getHourly(dateFrom, dateTo),
    enabled: tab === 'hourly',
  });

  const { data: staffKPI } = useQuery({
    queryKey: ['analytics-staff', dateFrom, dateTo],
    queryFn: () => analyticsApi.getStaffKPI(dateFrom, dateTo),
    enabled: tab === 'staff',
  });

  const ABC_COLORS = { A: '#10b981', B: '#f59e0b', C: '#ef4444' };
  const PIE_COLORS = ['#14b8a6', '#06b6d4', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#22c55e', '#f97316', '#64748b'];

  const tabs = [
    { key: 'overview', label: '📊 Обзор', icon: '📊' },
    { key: 'abc', label: '📋 ABC-Анализ', icon: '📋' },
    { key: 'hourly', label: '🕐 По часам', icon: '🕐' },
    { key: 'staff', label: '👥 Персонал', icon: '👥' },
  ] as const;

  return (
    <div className="p-6 space-y-6 text-white min-h-full">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black bg-gradient-to-r from-violet-400 to-fuchsia-500 bg-clip-text text-transparent">
            Аналитика
          </h1>
          <p className="text-neutral-400 text-sm mt-1">Подробный анализ продаж и эффективности</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            className="bg-neutral-800 border border-neutral-700 text-neutral-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500" />
          <span className="text-neutral-500">→</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
            className="bg-neutral-800 border border-neutral-700 text-neutral-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-violet-500" />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${
              tab === t.key
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20'
                : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700 border border-neutral-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ===== OVERVIEW TAB ===== */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Выручка', value: `${fmt(sales?.total_revenue || 0)} ₽`, icon: '💰', color: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/20', textColor: 'text-emerald-400' },
              { label: 'Заказов', value: sales?.total_orders || 0, icon: '🧾', color: 'from-blue-500/20 to-blue-500/5 border-blue-500/20', textColor: 'text-blue-400' },
              { label: 'Средний чек', value: `${fmt(sales?.avg_check || 0)} ₽`, icon: '📊', color: 'from-violet-500/20 to-violet-500/5 border-violet-500/20', textColor: 'text-violet-400' },
              { label: 'Гостей', value: sales?.total_guests || 0, icon: '👥', color: 'from-amber-500/20 to-amber-500/5 border-amber-500/20', textColor: 'text-amber-400' },
            ].map(card => (
              <div key={card.label} className={`bg-gradient-to-br ${card.color} border rounded-2xl p-5`}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">{card.icon}</span>
                  <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider">{card.label}</span>
                </div>
                <div className={`text-2xl font-black ${card.textColor}`}>{card.value}</div>
              </div>
            ))}
          </div>

          {/* Group By Selector + Sales Chart */}
          <div className="bg-neutral-800/50 border border-neutral-700 rounded-2xl p-5">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-neutral-200">Динамика продаж</h2>
              <div className="flex bg-neutral-800 rounded-xl border border-neutral-700 overflow-hidden">
                {(['day', 'week', 'month'] as const).map(g => (
                  <button key={g} onClick={() => setGroupBy(g)}
                    className={`px-3 py-1.5 text-xs font-bold transition-colors ${
                      groupBy === g ? 'bg-violet-600 text-white' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {g === 'day' ? 'День' : g === 'week' ? 'Неделя' : 'Месяц'}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-72">
              {salesLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : sales?.data && sales.data.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sales.data}>
                    <defs>
                      <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="period" tick={{ fill: '#888', fontSize: 11 }}
                      tickFormatter={(v) => { const d = new Date(v); return `${d.getDate()}.${String(d.getMonth()+1).padStart(2,'0')}`; }} />
                    <YAxis tick={{ fill: '#888', fontSize: 11 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}K`} />
                    <Tooltip
                      contentStyle={{ background: '#1a1a2e', border: '1px solid #333', borderRadius: 12, color: '#fff' }}
                      formatter={(value: any) => [`${fmt(value)} ₽`, 'Выручка']}
                      labelFormatter={(label) => { const d = new Date(label); return d.toLocaleDateString('ru-RU'); }}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#8b5cf6" fill="url(#revenueGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-neutral-500 italic">
                  Нет данных за выбранный период
                </div>
              )}
            </div>
          </div>

          {/* Top Items */}
          <div className="bg-neutral-800/50 border border-neutral-700 rounded-2xl p-5">
            <h2 className="text-lg font-bold text-neutral-200 mb-4">🏆 Топ-10 блюд по выручке</h2>
            {topItems?.items && topItems.items.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topItems.items} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                      <XAxis type="number" tick={{ fill: '#888', fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
                      <YAxis type="category" dataKey="name" width={120} tick={{ fill: '#ccc', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ background: '#1a1a2e', border: '1px solid #333', borderRadius: 12, color: '#fff' }}
                        formatter={(value: any) => [`${fmt(value)} ₽`, 'Выручка']}
                      />
                      <Bar dataKey="total_revenue" radius={[0, 6, 6, 0]}>
                        {topItems.items.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {topItems.items.map((item, i) => (
                    <div key={item.item_id} className="flex items-center gap-3 p-2 bg-neutral-900/50 rounded-lg">
                      <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black" 
                        style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] + '33', color: PIE_COLORS[i % PIE_COLORS.length] }}>
                        {i + 1}
                      </span>
                      <span className="flex-1 text-sm text-neutral-200 truncate">{item.name}</span>
                      <span className="text-xs text-neutral-400">{item.total_qty} шт</span>
                      <span className="text-sm font-bold text-emerald-400">{fmt(item.total_revenue)} ₽</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-neutral-500 italic">Нет данных</div>
            )}
          </div>
        </div>
      )}

      {/* ===== ABC TAB ===== */}
      {tab === 'abc' && (
        <div className="space-y-6">
          {/* ABC Summary */}
          <div className="grid grid-cols-3 gap-4">
            {abc?.summary && (['A', 'B', 'C'] as const).map(cat => (
              <div key={cat} className="bg-neutral-800/50 border border-neutral-700 rounded-2xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black"
                    style={{ backgroundColor: ABC_COLORS[cat] + '20', color: ABC_COLORS[cat] }}>
                    {cat}
                  </div>
                  <div>
                    <div className="text-white font-bold">{abc.summary[cat].count} блюд</div>
                    <div className="text-xs text-neutral-400">
                      {cat === 'A' ? '80% выручки' : cat === 'B' ? '15% выручки' : '5% выручки'}
                    </div>
                  </div>
                </div>
                <div className="text-lg font-bold" style={{ color: ABC_COLORS[cat] }}>
                  {fmt(abc.summary[cat].revenue)} ₽
                </div>
              </div>
            ))}
          </div>

          {/* ABC Pie Chart + Table */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-neutral-800/50 border border-neutral-700 rounded-2xl p-5">
              <h3 className="text-sm font-bold text-neutral-400 mb-4">Структура выручки</h3>
              <div className="h-60">
                {abc?.summary && (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={[
                        { name: 'A', value: abc.summary.A.revenue },
                        { name: 'B', value: abc.summary.B.revenue },
                        { name: 'C', value: abc.summary.C.revenue },
                      ]} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value">
                        <Cell fill={ABC_COLORS.A} />
                        <Cell fill={ABC_COLORS.B} />
                        <Cell fill={ABC_COLORS.C} />
                      </Pie>
                      <Legend formatter={(v) => <span className="text-neutral-300 text-sm font-bold">Категория {v}</span>} />
                      <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #333', borderRadius: 8, color: '#fff' }}
                        formatter={(value: any) => [`${fmt(value)} ₽`]} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 bg-neutral-800/50 border border-neutral-700 rounded-2xl p-5 overflow-x-auto">
              <h3 className="text-sm font-bold text-neutral-400 mb-4">Детализация по блюдам</h3>
              <table className="w-full text-sm">
                <thead className="text-neutral-500 uppercase text-xs border-b border-neutral-700">
                  <tr>
                    <th className="text-left py-2">Блюдо</th>
                    <th className="text-right py-2">Кол-во</th>
                    <th className="text-right py-2">Выручка</th>
                    <th className="text-right py-2">% выр.</th>
                    <th className="text-center py-2">Кат.</th>
                  </tr>
                </thead>
                <tbody>
                  {abc?.items?.map((item) => (
                    <tr key={item.item_id} className="border-b border-neutral-800 hover:bg-neutral-700/20">
                      <td className="py-2 text-neutral-200">{item.name}</td>
                      <td className="py-2 text-right text-neutral-400">{item.total_qty}</td>
                      <td className="py-2 text-right text-white font-medium">{fmt(item.total_revenue)} ₽</td>
                      <td className="py-2 text-right text-neutral-400">{item.revenue_pct}%</td>
                      <td className="py-2 text-center">
                        <span className="px-2 py-0.5 rounded-full text-xs font-black"
                          style={{ backgroundColor: ABC_COLORS[item.category] + '20', color: ABC_COLORS[item.category] }}>
                          {item.category}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(!abc?.items || abc.items.length === 0) && (
                <div className="text-center py-10 text-neutral-500 italic">Нет данных</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===== HOURLY TAB ===== */}
      {tab === 'hourly' && (
        <div className="space-y-6">
          {hourly?.peak_hour && (
            <div className="bg-gradient-to-r from-amber-500/10 to-amber-500/5 border border-amber-500/20 rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <span className="text-3xl">🔥</span>
                <div>
                  <div className="text-amber-400 font-black text-xl">Пик продаж: {hourly.peak_hour}</div>
                  <div className="text-neutral-400 text-sm">{hourly.peak_orders} заказов в пиковый час</div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-neutral-800/50 border border-neutral-700 rounded-2xl p-5">
            <h2 className="text-lg font-bold text-neutral-200 mb-4">Продажи по часам</h2>
            <div className="h-80">
              {hourly?.data && hourly.data.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hourly.data.filter(h => h.hour >= 8 && h.hour <= 23)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="label" tick={{ fill: '#888', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#888', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{ background: '#1a1a2e', border: '1px solid #333', borderRadius: 12, color: '#fff' }}
                      formatter={(value: any, name: any) => [
                        name === 'orders' ? `${value} заказов` : `${fmt(value)} ₽`,
                        name === 'orders' ? 'Заказы' : 'Выручка'
                      ]}
                    />
                    <Bar dataKey="orders" fill="#f59e0b" radius={[4, 4, 0, 0]} name="orders" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-neutral-500 italic">
                  Нет данных за выбранный период
                </div>
              )}
            </div>
          </div>

          {/* Heatmap */}
          <div className="bg-neutral-800/50 border border-neutral-700 rounded-2xl p-5">
            <h2 className="text-lg font-bold text-neutral-200 mb-4">Тепловая карта</h2>
            <div className="grid grid-cols-8 gap-1.5">
              {hourly?.data?.filter(h => h.hour >= 8 && h.hour <= 23).map(h => {
                const maxOrders = Math.max(...(hourly.data?.map(d => d.orders) || [1]));
                const intensity = maxOrders > 0 ? h.orders / maxOrders : 0;
                return (
                  <div key={h.hour} className="aspect-square rounded-lg flex flex-col items-center justify-center text-xs"
                    style={{
                      backgroundColor: intensity > 0.7 ? '#ef4444' : intensity > 0.4 ? '#f59e0b' : intensity > 0.1 ? '#22c55e' : '#262626',
                      opacity: Math.max(intensity, 0.3),
                    }}
                    title={`${h.label}: ${h.orders} заказов, ${fmt(h.revenue)} ₽`}
                  >
                    <span className="font-bold text-white">{h.label}</span>
                    <span className="text-white/70 text-[10px]">{h.orders}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===== STAFF KPI TAB ===== */}
      {tab === 'staff' && (
        <div className="space-y-6">
          {/* Staff Table */}
          <div className="bg-neutral-800/50 border border-neutral-700 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-neutral-700/50 text-neutral-300 uppercase text-xs font-bold tracking-wider">
                <tr>
                  <th className="px-5 py-3 text-left">Сотрудник</th>
                  <th className="px-5 py-3 text-left">Роль</th>
                  <th className="px-5 py-3 text-right">Заказов</th>
                  <th className="px-5 py-3 text-right">Выручка</th>
                  <th className="px-5 py-3 text-right">Ср. чек</th>
                  <th className="px-5 py-3 text-right">Часов</th>
                  <th className="px-5 py-3 text-right">₽/час</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-700/50">
                {staffKPI?.employees?.map((emp, i) => (
                  <tr key={emp.employee_id} className="hover:bg-neutral-700/20 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-violet-500/20 text-violet-400 flex items-center justify-center font-bold text-xs">
                          {i + 1}
                        </div>
                        <span className="text-white font-medium">{emp.employee_name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-neutral-400">{emp.role}</td>
                    <td className="px-5 py-3 text-right text-white">{emp.total_orders}</td>
                    <td className="px-5 py-3 text-right font-bold text-emerald-400">{fmt(emp.total_revenue)} ₽</td>
                    <td className="px-5 py-3 text-right text-violet-400">{fmt(emp.avg_check)} ₽</td>
                    <td className="px-5 py-3 text-right text-neutral-300">{emp.total_hours.toFixed(1)}</td>
                    <td className="px-5 py-3 text-right font-bold text-amber-400">{fmt(emp.revenue_per_hour)} ₽</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(!staffKPI?.employees || staffKPI.employees.length === 0) && (
              <div className="text-center py-10 text-neutral-500 italic">Нет данных</div>
            )}
          </div>

          {/* Staff Chart */}
          {staffKPI?.employees && staffKPI.employees.length > 0 && (
            <div className="bg-neutral-800/50 border border-neutral-700 rounded-2xl p-5">
              <h2 className="text-lg font-bold text-neutral-200 mb-4">Выручка по сотрудникам</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={staffKPI.employees}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis dataKey="employee_name" tick={{ fill: '#888', fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
                    <YAxis tick={{ fill: '#888', fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
                    <Tooltip
                      contentStyle={{ background: '#1a1a2e', border: '1px solid #333', borderRadius: 12, color: '#fff' }}
                      formatter={(value: any) => [`${fmt(value)} ₽`, 'Выручка']}
                    />
                    <Bar dataKey="total_revenue" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
