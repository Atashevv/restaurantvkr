import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../api/orders';
import type { Table } from '../api/orders';
import { useOrderStore } from '../store/orderStore';
import { useAuthStore } from '../../../store/authStore';

// Моковые столы на случай если бэкенд не запущен
const MOCK_TABLES: Table[] = [
  { id: 'mock-1', number: 1, zone: 'Зал', seats: 4, is_active: true },
  { id: 'mock-2', number: 2, zone: 'Зал', seats: 2, is_active: true },
  { id: 'mock-3', number: 3, zone: 'Зал', seats: 6, is_active: true },
  { id: 'mock-4', number: 4, zone: 'Терраса', seats: 4, is_active: true },
  { id: 'mock-5', number: 5, zone: 'Терраса', seats: 2, is_active: true },
  { id: 'mock-6', number: 6, zone: 'VIP', seats: 8, is_active: true },
  { id: 'mock-7', number: 7, zone: 'Зал', seats: 4, is_active: true },
  { id: 'mock-8', number: 8, zone: 'Зал', seats: 2, is_active: true },
  { id: 'mock-9', number: 9, zone: 'Бар', seats: 2, is_active: true },
  { id: 'mock-10', number: 10, zone: 'Бар', seats: 3, is_active: true },
];

interface Props {
  onTableSelect?: (table: Table) => void;
}

export const TableMap: React.FC<Props> = ({ onTableSelect }) => {
  const { data: apiTables = [], isLoading: tablesLoading } = useQuery({
    queryKey: ['tables'],
    queryFn: ordersApi.getTables,
    retry: 1,
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: ordersApi.getOrders,
    retry: 1,
  });

  // Используем API-столы, если они есть; иначе — моковые
  const tables = apiTables.length > 0 ? apiTables : MOCK_TABLES;

  const selectedTableId = useOrderStore((s) => s.selectedTableId);
  const setTable = useOrderStore((s) => s.setTable);
  const { user } = useAuthStore();
  const isAdmin = user?.role_code === 'admin' || user?.role_code === 'manager';
  
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTable, setNewTable] = useState({ number: '', zone: 'Зал', seats: '4' });

  const createTableMutation = useMutation({
    mutationFn: (data: Partial<Table>) => ordersApi.createTable(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      setShowAddModal(false);
      setNewTable({ number: '', zone: 'Зал', seats: '4' });
    },
    onError: (err) => {
      alert('Ошибка при создании стола: ' + (err as Error).message);
    }
  });

  const getTableStatus = (tableId: string) => {
    const activeOrder = orders.find(
      (o) => o.table_details?.id === tableId && !['paid', 'cancelled'].includes(o.status)
    );
    return activeOrder ? 'occupied' : 'available';
  };

  const handleSelect = (table: Table) => {
    setTable(table.id);
    onTableSelect?.(table);
  };

  const handleAddTable = (e: React.FormEvent) => {
    e.preventDefault();
    createTableMutation.mutate({
      number: parseInt(newTable.number),
      zone: newTable.zone,
      seats: parseInt(newTable.seats),
      is_active: true
    });
  };

  if (tablesLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 p-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-[120px] bg-neutral-800 rounded-2xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 p-4">
      {tables.map((table) => {
        const status = getTableStatus(table.id);
        const isSelected = selectedTableId === table.id;

        const bgColor =
          status === 'occupied'
            ? 'bg-red-500/20 border-red-500'
            : 'bg-emerald-500/20 border-emerald-500';

        const textColor = status === 'occupied' ? 'text-red-400' : 'text-emerald-400';

        return (
          <div
            key={table.id}
            onClick={() => handleSelect(table)}
            className={`
              relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300
              flex flex-col items-center justify-center min-h-[120px] shadow-lg backdrop-blur-sm
              hover:scale-105 active:scale-95
              ${bgColor}
              ${isSelected ? 'ring-4 ring-teal-400 ring-offset-2 ring-offset-neutral-900 border-teal-400' : ''}
            `}
          >
            <span className={`text-4xl font-black ${textColor}`}>{table.number}</span>
            <span className="text-xs text-neutral-400 mt-2 font-medium uppercase tracking-widest">
              {table.zone || 'Зал'}
            </span>

            <div className="absolute top-2 right-2 text-xs opacity-50 flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
              </svg>
              {table.seats}
            </div>

            {isSelected && (
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-teal-400 rounded-full animate-pulse" />
            )}
          </div>
        );
      })}

      {/* Кнопка добавления стола (только для админа/менеджера) */}
      {isAdmin && !showAddModal && (
        <div
          onClick={() => setShowAddModal(true)}
          className="relative p-6 rounded-2xl border-2 border-dashed border-neutral-700 bg-neutral-800/50 cursor-pointer transition-all duration-300 flex flex-col items-center justify-center min-h-[120px] hover:border-teal-500/50 hover:bg-teal-500/10 text-neutral-500 hover:text-teal-400"
        >
          <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
          </svg>
          <span className="text-xs font-bold uppercase tracking-widest">Новый стол</span>
        </div>
      )}

      {/* Форма добавления стола */}
      {isAdmin && showAddModal && (
        <div className="relative p-4 flex flex-col items-center justify-center min-h-[120px] rounded-2xl border-2 border-teal-500 shadow-[0_0_15px_rgba(20,184,166,0.3)] bg-gradient-to-br from-[#111118] to-teal-900/20 backdrop-blur-sm animate-scale-in col-span-2">
          <form onSubmit={handleAddTable} className="w-full flex gap-3 flex-wrap items-end">
            <div className="flex-1 min-w-[60px]">
              <label className="text-[10px] text-teal-400 font-bold uppercase tracking-widest mb-1 block">№</label>
              <input required type="number" min="1" value={newTable.number} onChange={e => setNewTable({...newTable, number: e.target.value})} className="w-full bg-black/50 border border-teal-500/30 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-teal-400" placeholder="№" />
            </div>
            <div className="flex-2 min-w-[80px]">
              <label className="text-[10px] text-teal-400 font-bold uppercase tracking-widest mb-1 block">Зона</label>
              <input required type="text" value={newTable.zone} onChange={e => setNewTable({...newTable, zone: e.target.value})} className="w-full bg-black/50 border border-teal-500/30 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-teal-400" placeholder="Зона" />
            </div>
            <div className="flex-1 min-w-[60px]">
              <label className="text-[10px] text-teal-400 font-bold uppercase tracking-widest mb-1 block">Мест</label>
              <input required type="number" min="1" value={newTable.seats} onChange={e => setNewTable({...newTable, seats: e.target.value})} className="w-full bg-black/50 border border-teal-500/30 rounded-lg px-2 py-1.5 text-white text-sm focus:outline-none focus:border-teal-400" placeholder="Мест" />
            </div>
            <div className="flex gap-2 w-full mt-2">
              <button type="submit" disabled={createTableMutation.isPending} className="flex-1 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold py-1.5 rounded-lg text-xs transition-all shadow-lg active:scale-95">
                {createTableMutation.isPending ? 'Загрузка...' : 'Готово'}
              </button>
              <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-bold py-1.5 rounded-lg text-xs transition-all">
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
