import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi, type FinanceSummary } from '../api/finance';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

const METHOD_LABELS: Record<string, string> = {
  cash: 'Наличные',
  card: 'Карта',
  qr: 'QR-код',
};

const PIE_COLORS = ['#14b8a6', '#6366f1', '#f59e0b', '#ef4444'];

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

export default function FinanceDashboard() {
  const [range, setRange] = useState(getDefaultRange);

  const { data: summary, isLoading } = useQuery<FinanceSummary>({
    queryKey: ['financeSummary', range.from, range.to],
    queryFn: () => financeApi.getSummary(range.from, range.to),
  });

  const pieData = useMemo(() => {
    if (!summary?.payment_split) return [];
    return Object.entries(summary.payment_split).map(([method, total]) => ({
      name: METHOD_LABELS[method] || method,
      value: total,
    }));
  }, [summary]);

  const chartData = useMemo(() => {
    if (!summary?.daily_revenue) return [];
    return summary.daily_revenue.map((d) => ({
      ...d,
      date: d.date.slice(5), // "MM-DD"
    }));
  }, [summary]);

  const cards = [
    { label: 'Выручка', value: summary?.total_revenue, icon: '💰', color: 'from-teal-500 to-emerald-600', suffix: ' ₽' },
    { label: 'Заказов', value: summary?.total_orders, icon: '🧾', color: 'from-indigo-500 to-violet-600', suffix: '' },
    { label: 'Средний чек', value: summary?.avg_check, icon: '📊', color: 'from-amber-500 to-orange-600', suffix: ' ₽' },
    { label: 'Зарплаты', value: summary?.total_salary, icon: '💼', color: 'from-violet-500 to-purple-600', suffix: ' ₽' },
    { label: 'Расходы', value: summary?.manual_expenses, icon: '📉', color: 'from-red-500 to-pink-600', suffix: ' ₽' },
    { label: 'Всего затрат', value: summary?.total_expenses, icon: '🔻', color: 'from-red-600 to-rose-700', suffix: ' ₽' },
    { label: 'Чистая прибыль', value: summary?.net_profit, icon: '🏆', color: (summary?.net_profit ?? 0) >= 0 ? 'from-teal-500 to-emerald-600' : 'from-red-500 to-pink-600', suffix: ' ₽' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-500">
            Финансы
          </h1>
          <p className="text-neutral-500 text-sm mt-1">Сводка доходов и расходов</p>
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

      {/* KPI Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-28 bg-neutral-800/50 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="bg-neutral-800/50 backdrop-blur-sm border border-neutral-700/50 rounded-2xl p-5 hover:border-neutral-600/80 transition-all group"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">{card.icon}</span>
                <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">{card.label}</span>
              </div>
              <div className={`text-xl font-black text-transparent bg-clip-text bg-gradient-to-r ${card.color}`}>
                {formatMoney(card.value ?? 0)}{card.suffix}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-neutral-800/30 border border-neutral-700/50 rounded-2xl p-6">
          <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-4">Выручка по дням</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#888' }} />
                <YAxis tick={{ fontSize: 11, fill: '#888' }} />
                <Tooltip
                  contentStyle={{
                    background: '#1a1a1a',
                    border: '1px solid #333',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '13px',
                  }}
                  formatter={(value: any) => [`${formatMoney(value)} ₽`, 'Выручка']}
                />
                <Bar dataKey="revenue" fill="url(#barGradient)" radius={[6, 6, 0, 0]} />
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.6} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-neutral-600 text-sm italic">
              Нет данных за выбранный период
            </div>
          )}
        </div>

        {/* Payment Methods Pie */}
        <div className="bg-neutral-800/30 border border-neutral-700/50 rounded-2xl p-6">
          <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-4">Способы оплаты</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                  label={({ name, percent }: any) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#1a1a1a',
                    border: '1px solid #333',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '13px',
                  }}
                  formatter={(value: any) => [`${formatMoney(value)} ₽`]}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', color: '#888' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-neutral-600 text-sm italic">
              Нет данных
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
