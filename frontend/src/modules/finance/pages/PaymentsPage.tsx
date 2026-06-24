import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { financeApi, type Payment } from '../api/finance';

const METHOD_BADGES: Record<string, { label: string; color: string; icon: string }> = {
  cash: { label: 'Наличные', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: '💵' },
  card: { label: 'Карта', color: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30', icon: '💳' },
  qr: { label: 'QR-код', color: 'bg-amber-500/15 text-amber-400 border-amber-500/30', icon: '📱' },
};

function formatMoney(v: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export default function PaymentsPage() {
  const [filterMethod, setFilterMethod] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const params: Record<string, string> = {};
  if (filterMethod) params.method = filterMethod;
  if (dateFrom) params.from = dateFrom;
  if (dateTo) params.to = dateTo;

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['payments', params],
    queryFn: () => financeApi.getPayments(params),
  });

  const totalAmount = payments.reduce((acc, p) => acc + Number(p.amount), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-500">
          Платежи
        </h1>
        <p className="text-neutral-500 text-sm mt-1">История всех платежей</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={filterMethod}
          onChange={(e) => setFilterMethod(e.target.value)}
          className="bg-neutral-800 border border-neutral-700 text-neutral-300 text-sm rounded-xl px-3 py-2 focus:ring-teal-500"
        >
          <option value="">Все методы</option>
          <option value="cash">💵 Наличные</option>
          <option value="card">💳 Карта</option>
          <option value="qr">📱 QR-код</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="bg-neutral-800 border border-neutral-700 text-neutral-300 text-sm rounded-xl px-3 py-2"
        />
        <span className="text-neutral-600">→</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="bg-neutral-800 border border-neutral-700 text-neutral-300 text-sm rounded-xl px-3 py-2"
        />

        <div className="ml-auto bg-neutral-800/50 border border-neutral-700/50 rounded-xl px-4 py-2 flex items-center gap-3">
          <div>
            <span className="text-xs text-neutral-500">Записей: </span>
            <span className="text-sm font-bold text-neutral-300">{payments.length}</span>
          </div>
          <div className="h-6 w-px bg-neutral-700" />
          <div>
            <span className="text-xs text-neutral-500">Итого: </span>
            <span className="text-sm font-black text-teal-400">{formatMoney(totalAmount)} ₽</span>
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-14 bg-neutral-800/50 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : payments.length === 0 ? (
        <div className="text-center py-16 text-neutral-600">
          <div className="text-4xl mb-3">💸</div>
          <p className="text-sm">Платежей за выбранный период нет</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-800">
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Дата/Время</th>
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Заказ</th>
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Метод</th>
                <th className="text-right text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Сумма</th>
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Скидка</th>
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Кассир</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((pay) => {
                const badge = METHOD_BADGES[pay.method] || METHOD_BADGES.cash;
                return (
                  <tr
                    key={pay.id}
                    className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors"
                  >
                    <td className="py-3 px-4 text-sm text-neutral-400 font-mono whitespace-nowrap">
                      {formatDateTime(pay.paid_at)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-sm font-medium text-neutral-200">{pay.order_number}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-bold border ${badge.color}`}>
                        <span>{badge.icon}</span>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="text-sm font-bold text-teal-400">{formatMoney(Number(pay.amount))} ₽</span>
                    </td>
                    <td className="py-3 px-4 text-sm text-neutral-500">
                      {pay.discount_name || '—'}
                    </td>
                    <td className="py-3 px-4 text-sm text-neutral-400">
                      {pay.cashier_name || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
