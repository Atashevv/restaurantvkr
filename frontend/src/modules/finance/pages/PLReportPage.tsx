import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi, type PLReport } from '../api/finance';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar, Cell,
} from 'recharts';

const CATEGORY_COLORS: Record<string, string> = {
  products: '#14b8a6',
  rent: '#6366f1',
  salary: '#f59e0b',
  utilities: '#3b82f6',
  equipment: '#8b5cf6',
  marketing: '#ec4899',
  other: '#6b7280',
};

function formatMoney(v: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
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

export default function PLReportPage() {
  const [range, setRange] = useState(getDefaultRange);

  const { data: pl, isLoading } = useQuery<PLReport>({
    queryKey: ['plReport', range.from, range.to],
    queryFn: () => financeApi.getPL(range.from, range.to),
  });

  const profitPercent = pl && Number(pl.total_revenue) > 0
    ? ((Number(pl.gross_profit) / Number(pl.total_revenue)) * 100).toFixed(1)
    : '0';

  const isProfit = (pl?.gross_profit ?? 0) >= 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
            P&L Отчёт
          </h1>
          <p className="text-neutral-500 text-sm mt-1">Прибыли и убытки</p>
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

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-neutral-800/50 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">💰</span>
                <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Доходы</span>
              </div>
              <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-500">
                {formatMoney(Number(pl?.total_revenue ?? 0))} ₽
              </div>
            </div>

            <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">📉</span>
                <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Расходы</span>
              </div>
              <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-pink-500">
                {formatMoney(Number(pl?.total_expenses ?? 0))} ₽
              </div>
            </div>

            <div className={`bg-neutral-800/50 border rounded-2xl p-6 ${isProfit ? 'border-emerald-500/30' : 'border-red-500/30'}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">{isProfit ? '🏆' : '⚠️'}</span>
                <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
                  {isProfit ? 'Прибыль' : 'Убыток'}
                </span>
                <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${isProfit ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                  {profitPercent}%
                </span>
              </div>
              <div className={`text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r ${isProfit ? 'from-teal-400 to-emerald-500' : 'from-red-400 to-pink-500'}`}>
                {formatMoney(Number(pl?.gross_profit ?? 0))} ₽
              </div>
            </div>
          </div>

          {/* Revenue vs Expenses Chart */}
          <div className="bg-neutral-800/30 border border-neutral-700/50 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-4">Доходы по дням</h3>
            {pl?.revenue_by_day && pl.revenue_by_day.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={pl.revenue_by_day.map((d) => ({ ...d, day: d.day.slice(5) }))}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#888' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#888' }} />
                  <Tooltip
                    contentStyle={{
                      background: '#1a1a1a', border: '1px solid #333',
                      borderRadius: '12px', color: '#fff', fontSize: '13px',
                    }}
                    formatter={(value: any) => [`${formatMoney(value)} ₽`, 'Выручка']}
                  />
                  <Area type="monotone" dataKey="total" stroke="#14b8a6" strokeWidth={2} fill="url(#revenueGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[280px] flex items-center justify-center text-neutral-600 text-sm italic">
                Нет данных за выбранный период
              </div>
            )}
          </div>

          {/* Expense Breakdown */}
          <div className="bg-neutral-800/30 border border-neutral-700/50 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-4">Структура расходов</h3>
            {pl?.expense_breakdown && pl.expense_breakdown.length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={pl.expense_breakdown} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#888' }} />
                    <YAxis
                      type="category"
                      dataKey="category_display"
                      tick={{ fontSize: 12, fill: '#aaa' }}
                      width={100}
                    />
                    <Tooltip
                      contentStyle={{
                        background: '#1a1a1a', border: '1px solid #333',
                        borderRadius: '12px', color: '#fff', fontSize: '13px',
                      }}
                      formatter={(value: any) => [`${formatMoney(value)} ₽`]}
                    />
                    <Bar dataKey="total" radius={[0, 6, 6, 0]}>
                      {pl.expense_breakdown.map((entry, i) => (
                        <Cell key={i} fill={CATEGORY_COLORS[entry.category] || '#6b7280'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>

                <div className="space-y-3">
                  {pl.expense_breakdown.map((e) => {
                    const pct = Number(pl.total_expenses) > 0
                      ? ((e.total / Number(pl.total_expenses)) * 100).toFixed(1)
                      : '0';
                    return (
                      <div key={e.category} className="flex items-center gap-3">
                        <div
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ background: CATEGORY_COLORS[e.category] || '#6b7280' }}
                        />
                        <span className="text-sm text-neutral-300 flex-1">{e.category_display}</span>
                        <span className="text-xs text-neutral-500">{pct}%</span>
                        <span className="text-sm font-bold text-neutral-200">{formatMoney(e.total)} ₽</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-neutral-600 text-sm italic">
                Нет расходов за выбранный период
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
