import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TableMap } from '../components/TableMap';
import { useOrderStore } from '../store/orderStore';
import { menuApi } from '../../../api/menu';
import { ordersApi } from '../api/orders';

export default function POSScreen() {
  const queryClient = useQueryClient();
  const { data: menuItems = [] } = useQuery({
    queryKey: ['menuItems'],
    queryFn: () => menuApi.getItems(),
  });

  const { data: activeOrders = [] } = useQuery({
    queryKey: ['orders'],
    queryFn: ordersApi.getOrders,
  });

  const draftOrder = useOrderStore((s) => s.draftOrder);
  const selectedTableId = useOrderStore((s) => s.selectedTableId);
  const addItem = useOrderStore((s) => s.addItem);
  const removeItem = useOrderStore((s) => s.removeItem);
  const clearDraft = useOrderStore((s) => s.clearDraft);

  const [view, setView] = useState<'tables' | 'menu'>('tables');
  const [showCart, setShowCart] = useState(false);
  const [confirmPay, setConfirmPay] = useState(false);
  const [payMethod, setPayMethod] = useState<'cash' | 'card' | 'qr'>('cash');

  // Find if current table already has an active order
  const tableOrder = activeOrders.find(
    (o) => o.table_details?.id === selectedTableId && !['paid', 'cancelled'].includes(o.status)
  );

  const sendToKitchenMutation = useMutation({
    mutationFn: async () => {
      const mappedItems = draftOrder.map((di) => ({
        item_id: di.item_id,
        quantity: di.quantity,
      }));

      console.log('📤 Sending to kitchen:', { tableOrder: !!tableOrder, items: mappedItems, selectedTableId });

      if (tableOrder) {
        return await ordersApi.addItemsToOrder(tableOrder.id, mappedItems);
      } else {
        const order = await ordersApi.createOrder({
          table_id: selectedTableId || undefined,
          order_type: 'dine_in',
        });
        console.log('📦 Order created:', order.id);
        return await ordersApi.addItemsToOrder(order.id, mappedItems);
      }
    },
    onSuccess: (data) => {
      console.log('✅ Order sent successfully:', data);
      clearDraft();
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      alert('Заказ отправлен на кухню!');
    },
    onError: (err: any) => {
      console.error('❌ Send to kitchen failed:', err);
      alert('Ошибка отправки заказа: ' + (err?.response?.data?.detail || err?.message || 'Неизвестная ошибка'));
    },
  });

  const serveItemMutation = useMutation({
    mutationFn: ({ itemId, status }: { itemId: string; status: string }) =>
      ordersApi.updateOrderItemStatus(itemId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  const payOrderMutation = useMutation({
    mutationFn: async () => {
      const result = await ordersApi.updateOrderStatus(tableOrder!.id, 'paid', payMethod);
      return result;
    },
    onSuccess: () => {
      setConfirmPay(false);
      setView('tables');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      alert('✅ Чек оплачен. Стол свободен!');
    },
    onError: (err: any) => {
      console.error('Pay error:', err);
      alert('Ошибка оплаты: ' + (err?.response?.data?.error || err.message || 'Неизвестная ошибка'));
    },
  });

  const draftTotal = draftOrder.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const activeTotal = tableOrder?.total || 0;

  const getStatusBadge = (status: string) => {
    const statuses: Record<string, { label: string; color: string }> = {
      pending: { label: 'Ожидает', color: 'bg-neutral-700 text-neutral-400' },
      cooking: { label: 'Готовится', color: 'bg-amber-500/20 text-amber-500 border-amber-500/30' },
      ready: { label: 'Готово', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30 animate-pulse' },
      served: { label: 'Подано', color: 'bg-teal-500/10 text-teal-600 border-teal-500/10' },
    };
    const s = statuses[status] || statuses.pending;
    return (
      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border uppercase tracking-tighter ${s.color}`}>
        {s.label}
      </span>
    );
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-neutral-900 relative">
      {/* ЛЕВАЯ ЧАСТЬ - Выбор */}
      <div className="flex-1 flex flex-col bg-neutral-900/50 min-w-0">
        <div className="p-4 border-b border-neutral-800 flex gap-3 shrink-0 flex-wrap items-center">
          <button
            className={`px-4 py-2 rounded-lg font-bold transition-all text-sm ${
              view === 'tables'
                ? 'bg-teal-600 text-white shadow-lg'
                : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
            }`}
            onClick={() => setView('tables')}
          >
            Карта столов
          </button>
          <button
            className={`px-4 py-2 rounded-lg font-bold transition-all text-sm ${
              view === 'menu'
                ? 'bg-teal-600 text-white shadow-lg'
                : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'
            }`}
            onClick={() => {
              if (!selectedTableId) {
                alert('Сначала выберите стол!');
                return;
              }
              setView('menu');
            }}
          >
            Меню
          </button>

          {/* Кнопка корзины для мобильных */}
          <button
            onClick={() => setShowCart(!showCart)}
            className="lg:hidden ml-auto flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all bg-neutral-800 text-neutral-300 hover:bg-neutral-700 text-sm border border-neutral-700"
          >
            🛒
            {(draftOrder.length > 0 || tableOrder) && (
              <span className="bg-teal-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                {draftOrder.length + (tableOrder?.items.length || 0)}
              </span>
            )}
            <span className="font-bold text-teal-400">{draftTotal + Number(activeTotal)} ₽</span>
          </button>

          {selectedTableId && (
            <div className="hidden sm:flex items-center ml-auto lg:ml-0">
              <span className="text-neutral-500 text-sm mr-2">Стол:</span>
              <span className="text-teal-400 font-bold text-sm bg-teal-500/10 px-3 py-1 rounded-lg border border-teal-500/20">
                ✓
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto">
          {view === 'tables' && <TableMap onTableSelect={() => setView('menu')} />}

          {view === 'menu' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 p-4">
              {menuItems
                .filter((i) => i.is_active)
                .map((item) => (
                  <div
                    key={item.id}
                    onClick={() =>
                      addItem({
                        item_id: item.id,
                        name: item.name,
                        price: item.price,
                        quantity: 1,
                      })
                    }
                    className="bg-neutral-800 p-3 rounded-xl cursor-pointer hover:bg-neutral-700 hover:scale-[1.02] transition-all text-center flex flex-col justify-between h-24 border border-neutral-700 shadow-md"
                  >
                    <span className="font-semibold text-neutral-200 line-clamp-2 text-sm">
                      {item.name}
                    </span>
                    <span className="text-teal-400 font-bold text-sm">{item.price} ₽</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* ПРАВАЯ ЧАСТЬ - Текущий чек */}
      {showCart && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setShowCart(false)}
        />
      )}

      <div
        className={`
          bg-neutral-800 flex flex-col shadow-2xl z-40 shrink-0 border-l border-neutral-700
          fixed top-0 right-0 h-full w-80 transition-transform duration-300
          lg:static lg:translate-x-0 lg:w-72 xl:w-80
          ${showCart ? 'translate-x-0' : 'translate-x-full'}
        `}
      >
        <div className="p-5 bg-neutral-900 border-b border-neutral-700 shrink-0">
          <h2 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-600">
            Детали стола
          </h2>
          <p className="text-neutral-400 font-medium mt-1 text-sm">
            Стол:{' '}
            {selectedTableId ? (
              <span className="text-white bg-neutral-700 px-2 py-0.5 rounded ml-1 text-xs">
                Выбран
              </span>
            ) : (
              <span className="text-red-400">Не выбран</span>
            )}
          </p>
        </div>

        <div className="flex-1 overflow-auto">
          {/* СЕКЦИЯ: Активный заказ (уже на кухне) */}
          {tableOrder && (
            <div className="p-4 border-b border-neutral-900/50 bg-neutral-900/30">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Отправлено на кухню</h3>
                <span className="text-[10px] text-teal-500 font-mono">#{tableOrder.id.slice(0, 4)}</span>
              </div>
              <div className="space-y-2">
                {tableOrder.items.map((it) => (
                  <div key={it.id} className="bg-neutral-900/40 p-2 rounded-lg border border-neutral-700/30">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs font-medium text-neutral-200">{it.item_details?.name}</span>
                      <span className="text-[10px] font-bold text-neutral-400">{it.quantity} шт</span>
                    </div>
                    <div className="flex justify-between items-center">
                      {getStatusBadge(it.status)}
                      {it.status === 'ready' && (
                        <button
                          onClick={() => serveItemMutation.mutate({ itemId: it.id, status: 'served' })}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded font-bold transition-all shadow-sm"
                        >
                          ПОДАТЬ ⚡
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* СЕКЦИЯ: Корзина (новые позиции) */}
          <div className="p-4">
            <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest mb-3">Новые позиции</h3>
            {draftOrder.length === 0 ? (
              <div className="py-8 text-center text-neutral-600 text-sm italic">
                Выберите блюда в меню
              </div>
            ) : (
              <div className="space-y-2">
                {draftOrder.map((item) => (
                  <div
                    key={item.item_id}
                    className="flex justify-between items-center p-2 bg-neutral-900/50 rounded-lg border border-neutral-700/50"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-neutral-200 text-xs truncate">{item.name}</div>
                      <div className="text-teal-400 text-[10px] mt-0.5">
                        {item.price} ₽ x {item.quantity}
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem(item.item_id)}
                      className="ml-2 w-6 h-6 rounded-full bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center text-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="p-5 bg-neutral-900 border-t border-neutral-800 mt-auto shrink-0 space-y-3">
          <div className="flex justify-between items-center mb-1">
            <span className="text-neutral-500 font-medium text-xs">Итого к оплате:</span>
            <span className="text-xl font-black text-white">{draftTotal + Number(activeTotal)} ₽</span>
          </div>

          <div className="flex flex-col gap-2">
            {draftOrder.length > 0 && (
              <button
                disabled={!selectedTableId || sendToKitchenMutation.isPending}
                onClick={() => sendToKitchenMutation.mutate()}
                className="w-full bg-teal-600 hover:bg-teal-500 disabled:bg-neutral-700 disabled:text-neutral-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all active:scale-95 text-sm"
              >
                {sendToKitchenMutation.isPending ? 'Отправка...' : tableOrder ? 'Дозаказать 🍳' : 'Начать заказ 🍳'}
              </button>
            )}

            {tableOrder && draftOrder.length === 0 && !confirmPay && (
              <button
                onClick={() => setConfirmPay(true)}
                className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl shadow-inner transition-all border border-emerald-500/20 text-sm active:scale-95"
              >
                Оплатить и закрыть 💰
              </button>
            )}

            {/* Подтверждение оплаты с выбором метода */}
            {confirmPay && tableOrder && (
              <div className="bg-neutral-900 border border-emerald-500/30 rounded-xl p-3 space-y-3">
                <p className="text-xs text-neutral-300 font-bold text-center">Способ оплаты:</p>
                <div className="flex gap-2">
                  {([
                    { key: 'cash' as const, label: '💵 Нал', bg: '#059669' },
                    { key: 'card' as const, label: '💳 Карта', bg: '#2563eb' },
                    { key: 'qr' as const, label: '📱 QR', bg: '#7c3aed' },
                  ]).map((m) => (
                    <button
                      key={m.key}
                      onClick={() => setPayMethod(m.key)}
                      className="flex-1 py-2 rounded-lg text-xs font-bold transition-all border"
                      style={payMethod === m.key
                        ? { backgroundColor: m.bg, color: 'white', borderColor: m.bg }
                        : { backgroundColor: '#262626', color: '#999', borderColor: '#404040' }
                      }
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmPay(false)}
                    className="flex-1 bg-neutral-700 hover:bg-neutral-600 text-neutral-300 font-bold py-2.5 rounded-lg text-xs transition-all"
                  >
                    Отмена
                  </button>
                  <button
                    disabled={payOrderMutation.isPending}
                    onClick={() => payOrderMutation.mutate()}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg text-xs transition-all active:scale-95"
                  >
                    {payOrderMutation.isPending ? '⏳...' : `Оплатить ${Number(activeTotal)} ₽`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
