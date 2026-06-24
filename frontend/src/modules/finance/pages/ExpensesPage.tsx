import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { financeApi, type Expense } from '../api/finance';

const CATEGORY_OPTIONS = [
  { value: 'products', label: 'Продукты' },
  { value: 'rent', label: 'Аренда' },
  { value: 'salary', label: 'Зарплата' },
  { value: 'utilities', label: 'Коммунальные' },
  { value: 'equipment', label: 'Оборудование' },
  { value: 'marketing', label: 'Маркетинг' },
  { value: 'other', label: 'Прочее' },
];

const CATEGORY_ICONS: Record<string, string> = {
  products: '🥩',
  rent: '🏠',
  salary: '💼',
  utilities: '💡',
  equipment: '🔧',
  marketing: '📢',
  other: '📦',
};

function formatMoney(v: number) {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(v);
}

export default function ExpensesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [form, setForm] = useState({
    category: 'products',
    amount: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
  });

  const params: Record<string, string> = {};
  if (filterCategory) params.category = filterCategory;
  if (dateFrom) params.from = dateFrom;
  if (dateTo) params.to = dateTo;

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['expenses', params],
    queryFn: () => financeApi.getExpenses(params),
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Expense>) => financeApi.createExpense(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      setShowForm(false);
      setForm({ category: 'products', amount: '', description: '', date: new Date().toISOString().slice(0, 10) });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => financeApi.deleteExpense(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expenses'] }),
  });

  const totalExpenses = expenses.reduce((acc, e) => acc + Number(e.amount), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-pink-500">
            Расходы
          </h1>
          <p className="text-neutral-500 text-sm mt-1">Учёт расходов ресторана</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-5 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-xl shadow-lg transition-all text-sm"
        >
          {showForm ? 'Отмена' : '+ Добавить расход'}
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-2xl p-6 space-y-4 animate-in">
          <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider">Новый расход</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-neutral-500 mb-1.5 font-medium">Категория</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:ring-teal-500 focus:border-teal-500"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1.5 font-medium">Сумма (₽)</label>
              <input
                type="number"
                value={form.amount}
                onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                placeholder="0"
                className="w-full bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:ring-teal-500 focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1.5 font-medium">Дата</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:ring-teal-500 focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1.5 font-medium">Описание</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Необязательно"
                className="w-full bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-xl px-3 py-2.5 text-sm focus:ring-teal-500 focus:border-teal-500"
              />
            </div>
          </div>
          <button
            disabled={!form.amount || createMutation.isPending}
            onClick={() => createMutation.mutate({
              category: form.category,
              amount: Number(form.amount),
              description: form.description,
              date: form.date,
            } as Partial<Expense>)}
            className="px-6 py-2.5 bg-teal-600 hover:bg-teal-500 disabled:bg-neutral-700 disabled:text-neutral-500 text-white font-bold rounded-xl transition-all text-sm"
          >
            {createMutation.isPending ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="bg-neutral-800 border border-neutral-700 text-neutral-300 text-sm rounded-xl px-3 py-2 focus:ring-teal-500"
        >
          <option value="">Все категории</option>
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          placeholder="С"
          className="bg-neutral-800 border border-neutral-700 text-neutral-300 text-sm rounded-xl px-3 py-2"
        />
        <span className="text-neutral-600">→</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          placeholder="По"
          className="bg-neutral-800 border border-neutral-700 text-neutral-300 text-sm rounded-xl px-3 py-2"
        />

        <div className="ml-auto bg-neutral-800/50 border border-neutral-700/50 rounded-xl px-4 py-2">
          <span className="text-xs text-neutral-500 mr-2">Итого:</span>
          <span className="text-lg font-black text-red-400">{formatMoney(totalExpenses)} ₽</span>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-neutral-800/50 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : expenses.length === 0 ? (
        <div className="text-center py-16 text-neutral-600">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-sm">Расходов за выбранный период нет</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-neutral-800">
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Категория</th>
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Описание</th>
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Дата</th>
                <th className="text-right text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Сумма</th>
                <th className="text-left text-xs font-bold text-neutral-500 uppercase tracking-wider py-3 px-4">Автор</th>
                <th className="w-12"></th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((exp) => (
                <tr
                  key={exp.id}
                  className="border-b border-neutral-800/50 hover:bg-neutral-800/30 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{CATEGORY_ICONS[exp.category] || '📦'}</span>
                      <span className="text-sm font-medium text-neutral-200">{exp.category_display}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-neutral-400 max-w-xs truncate">
                    {exp.description || '—'}
                  </td>
                  <td className="py-3 px-4 text-sm text-neutral-400 font-mono">
                    {exp.date}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className="text-sm font-bold text-red-400">{formatMoney(Number(exp.amount))} ₽</span>
                  </td>
                  <td className="py-3 px-4 text-sm text-neutral-500">
                    {exp.created_by_name || '—'}
                  </td>
                  <td className="py-3 px-2">
                    <button
                      onClick={() => {
                        if (confirm('Удалить расход?')) deleteMutation.mutate(exp.id);
                      }}
                      className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center text-xs"
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
