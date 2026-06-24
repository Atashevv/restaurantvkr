import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '../api/orders';
import { useOrderWebSocket } from '../hooks/useOrderWebSocket';
import { useAuthStore } from '../../../store/authStore';

interface ColumnItem {
  id: string;
  quantity: number;
  status: string;
  item_details?: { id: string; name: string; price: number };
  table: { id: string; number: number; zone: string; seats: number; is_active: boolean } | null;
  modifiers?: { id: string; name: string; price_delta: number }[];
  comment: string;
}

type TabType = 'pending' | 'cooking' | 'ready';

function KitchenCard({
  item,
  statusType,
  onStatusChange,
  isPending,
}: {
  item: ColumnItem;
  statusType: TabType;
  onStatusChange: (itemId: string, currentStatus: string) => void;
  isPending: boolean;
}) {
  const borderColor =
    statusType === 'pending' ? '#f59e0b' : statusType === 'cooking' ? '#3b82f6' : '#10b981';

  return (
    <div
      className="bg-neutral-800 rounded-2xl shadow-xl border border-neutral-700 overflow-hidden"
      style={{ borderLeftWidth: 5, borderLeftColor: borderColor }}
    >
      <div className="p-4 sm:p-5">
        {/* Шапка карточки */}
        <div className="flex justify-between items-start gap-2 mb-3">
          <span className="font-bold text-white text-base sm:text-lg leading-tight">
            {item.quantity} × {item.item_details?.name || 'Блюдо'}
          </span>
          <span
            className="shrink-0 text-xs font-mono font-bold px-3 py-1.5 rounded-xl bg-neutral-700 text-neutral-200"
          >
            {item.table ? `Стол ${item.table.number}` : 'Навынос'}
          </span>
        </div>

        {/* Модификаторы */}
        {item.modifiers && item.modifiers.length > 0 && (
          <div className="mb-2 text-sm text-neutral-400">
            + {item.modifiers.map((m) => m.name).join(', ')}
          </div>
        )}

        {/* Комментарий */}
        {item.comment && (
          <div className="mb-3 text-sm text-yellow-400 italic bg-yellow-400/5 rounded-lg px-3 py-2 border border-yellow-400/20">
            💬 {item.comment}
          </div>
        )}

        {/* Кнопка действия */}
        {statusType !== 'ready' && (
          <button
            disabled={isPending}
            onClick={() => onStatusChange(item.id, item.status)}
            className="w-full mt-1 py-3 sm:py-4 rounded-xl font-bold text-sm sm:text-base transition-all active:scale-95 disabled:opacity-50"
            style={{
              backgroundColor: statusType === 'pending' ? '#2563eb' : '#059669',
              color: 'white',
            }}
          >
            {statusType === 'pending' ? '👨‍🍳 Взять в работу' : '✅ Готово'}
          </button>
        )}

        {statusType === 'ready' && (
          <div className="w-full mt-1 py-2 rounded-xl text-center text-emerald-400 font-bold text-sm bg-emerald-500/10 border border-emerald-500/20">
            ✅ Ожидает подачи
          </div>
        )}
      </div>
    </div>
  );
}

const TAB_CONFIG: { key: TabType; label: string; emoji: string; color: string }[] = [
  { key: 'pending', label: 'Ожидают', emoji: '⏳', color: '#f59e0b' },
  { key: 'cooking', label: 'Готовятся', emoji: '🔥', color: '#3b82f6' },
  { key: 'ready', label: 'На раздаче', emoji: '✅', color: '#10b981' },
];

export default function KitchenScreen() {
  useOrderWebSocket();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isCook = user?.role_code === 'cook' || user?.role_code === 'admin' || user?.role_code === 'manager';

  const [activeTab, setActiveTab] = useState<TabType>('pending');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: ordersApi.getOrders,
    refetchInterval: 8000,
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ itemId, currentStatus }: { itemId: string; currentStatus: string }) => {
      const nextStatus = currentStatus === 'pending' ? 'cooking' : 'ready';
      return ordersApi.updateOrderItemStatus(itemId, nextStatus);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-neutral-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-neutral-400 text-sm font-medium">Загрузка кухни...</p>
        </div>
      </div>
    );
  }

  // Извлекаем все активные позиции заказов
  const allItems = orders
    .filter((o) => !['paid', 'cancelled'].includes(o.status))
    .flatMap((o) =>
      o.items.map((i) => ({
        ...i,
        orderId: o.id,
        table: o.table_details,
        orderType: o.order_type,
      }))
    )
    .filter((i) => i.status !== 'served');

  const pendingItems = allItems.filter((i) => i.status === 'pending');
  const cookingItems = allItems.filter((i) => i.status === 'cooking');
  const readyItems = allItems.filter((i) => i.status === 'ready');

  const itemsByTab: Record<TabType, typeof allItems> = {
    pending: pendingItems,
    cooking: cookingItems,
    ready: readyItems,
  };

  const handleStatusChange = (itemId: string, currentStatus: string) => {
    if (!isCook) return;
    updateStatusMutation.mutate({ itemId, currentStatus });
  };

  const currentTabConfig = TAB_CONFIG.find((t) => t.key === activeTab)!;

  return (
    <div className="h-full flex flex-col bg-neutral-950 overflow-hidden">

      {/* ─────────────── МОБИЛЬНЫЙ РЕЖИМ (md и ниже) ─────────────── */}
      <div className="flex flex-col h-full md:hidden">

        {/* Табы */}
        <div className="flex shrink-0 bg-neutral-900 border-b border-neutral-800">
          {TAB_CONFIG.map((tab) => {
            const count = itemsByTab[tab.key].length;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className="flex-1 py-3 flex flex-col items-center gap-0.5 transition-all relative"
                style={isActive ? { borderBottomWidth: 3, borderBottomColor: tab.color } : {}}
              >
                <span className="text-lg">{tab.emoji}</span>
                <span
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: isActive ? tab.color : '#6b7280' }}
                >
                  {tab.label}
                </span>
                {count > 0 && (
                  <span
                    className="absolute top-2 right-3 text-[10px] font-black text-white rounded-full w-5 h-5 flex items-center justify-center"
                    style={{ backgroundColor: tab.color }}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Заголовок активной вкладки */}
        <div
          className="px-4 py-3 shrink-0 flex items-center justify-between"
          style={{ backgroundColor: `${currentTabConfig.color}18` }}
        >
          <span className="font-bold text-white text-base">
            {currentTabConfig.emoji} {currentTabConfig.label}
          </span>
          <span
            className="text-xs font-bold px-3 py-1 rounded-full text-white"
            style={{ backgroundColor: currentTabConfig.color + '44', color: currentTabConfig.color }}
          >
            {itemsByTab[activeTab].length} поз.
          </span>
        </div>

        {/* Список карточек */}
        <div className="flex-1 overflow-auto p-3 space-y-3 pb-safe">
          {itemsByTab[activeTab].length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-neutral-600 gap-3">
              <span className="text-5xl opacity-30">🍽️</span>
              <p className="font-medium text-sm">Пусто</p>
            </div>
          ) : (
            itemsByTab[activeTab].map((item) => (
              <KitchenCard
                key={item.id}
                item={item}
                statusType={activeTab}
                onStatusChange={handleStatusChange}
                isPending={updateStatusMutation.isPending || !isCook}
              />
            ))
          )}
        </div>
      </div>

      {/* ─────────────── ДЕСКТОП РЕЖИМ (md и выше) ─────────────── */}
      <div className="hidden md:grid md:grid-cols-3 gap-5 h-full p-5">
        {TAB_CONFIG.map((tab) => {
          const items = itemsByTab[tab.key];
          return (
            <div
              key={tab.key}
              className="flex flex-col bg-neutral-900 rounded-2xl overflow-hidden shadow-2xl border border-neutral-800"
            >
              {/* Заголовок колонки */}
              <div
                className="px-5 py-4 shrink-0 flex justify-between items-center bg-neutral-800/80"
                style={{ borderBottomWidth: 2, borderBottomColor: tab.color + '44' }}
              >
                <h2
                  className="font-black uppercase tracking-widest text-sm"
                  style={{ color: tab.color }}
                >
                  {tab.emoji} {tab.label}
                </h2>
                <span
                  className="text-xs font-bold px-3 py-1 rounded-full text-white"
                  style={{ backgroundColor: tab.color + '33', color: tab.color }}
                >
                  {items.length}
                </span>
              </div>

              {/* Карточки */}
              <div className="flex-1 overflow-auto p-4 space-y-3">
                {items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-32 text-neutral-700 gap-2">
                    <span className="text-3xl opacity-30">🍽️</span>
                    <p className="text-xs font-medium uppercase tracking-widest">Пусто</p>
                  </div>
                ) : (
                  items.map((item) => (
                    <KitchenCard
                      key={item.id}
                      item={item}
                      statusType={tab.key}
                      onStatusChange={handleStatusChange}
                      isPending={updateStatusMutation.isPending || !isCook}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
