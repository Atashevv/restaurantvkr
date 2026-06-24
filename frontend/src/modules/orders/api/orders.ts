import client from '../../../api/client';

export interface Table {
  id: string;
  number: number;
  zone: string;
  seats: number;
  is_active: boolean;
}

export interface OrderItem {
  id: string;
  item_id?: string;
  item_details?: {
    id: string;
    name: string;
    price: number;
  };
  quantity: number;
  price: number;
  status: string;
  comment: string;
  modifiers?: { id: string; name: string; price_delta: number }[];
}

export interface Order {
  id: string;
  table_id: string | null;
  table_details: Table | null;
  status: string;
  order_type: string;
  waiter?: string;
  subtotal: number;
  total: number;
  items: OrderItem[];
  created_at: string;
}

export const ordersApi = {
  getTables: async (): Promise<Table[]> => {
    try {
      const res = await client.get('/orders/tables/');
      return Array.isArray(res.data) ? res.data : res.data.results || [];
    } catch {
      return []; // TableMap уже имеет свои MOCK_TABLES
    }
  },

  createTable: async (data: Partial<Table>): Promise<Table> => {
    try {
      const res = await client.post('/orders/tables/', data);
      return res.data;
    } catch {
      throw new Error('Не удалось создать стол');
    }
  },

  getOrders: async (): Promise<Order[]> => {
    try {
      const res = await client.get('/orders/orders/');
      const data = Array.isArray(res.data) ? res.data : res.data.results || [];
      return data;
    } catch (err) {
      console.error('❌ getOrders failed:', err);
      return [];
    }
  },

  createOrder: async (data: Partial<Order>): Promise<Order> => {
    try {
      const res = await client.post('/orders/orders/', data);
      return res.data;
    } catch {
      // Демо: создаём локальный заказ
      console.warn('⚠️ Бэкенд недоступен — заказ создан в демо-режиме');
      return {
        id: `order-demo-${Date.now()}`,
        table_id: data.table_id || null,
        table_details: null,
        status: 'pending',
        order_type: data.order_type || 'dine_in',
        subtotal: 0,
        total: 0,
        items: [],
        created_at: new Date().toISOString(),
      };
    }
  },

  addItemsToOrder: async (
    orderId: string,
    items: { item_id: string; quantity: number; comment?: string }[]
  ): Promise<Order> => {
    try {
      const res = await client.post(`/orders/orders/${orderId}/add-items/`, { items });
      return res.data;
    } catch {
      console.warn('⚠️ Бэкенд недоступен — позиции добавлены в демо-режиме');
      return {
        id: orderId,
        table_id: null,
        table_details: null,
        status: 'pending',
        order_type: 'dine_in',
        subtotal: 0,
        total: 0,
        items: items.map((it, idx) => ({
          id: `oi-demo-${idx}`,
          item_id: it.item_id,
          quantity: it.quantity,
          price: 0,
          status: 'pending',
          comment: it.comment || '',
        })),
        created_at: new Date().toISOString(),
      };
    }
  },

  updateOrderStatus: async (orderId: string, status: string, paymentMethod?: string): Promise<Order> => {
    try {
      const data: Record<string, string> = { status };
      if (paymentMethod) data.payment_method = paymentMethod;
      const res = await client.patch(`/orders/orders/${orderId}/status/`, data);
      return res.data;
    } catch {
      return { id: orderId, table_id: null, table_details: null, status, order_type: 'dine_in', subtotal: 0, total: 0, items: [], created_at: new Date().toISOString() };
    }
  },

  updateOrderItemStatus: async (itemId: string, status: string): Promise<OrderItem> => {
    try {
      const res = await client.patch(`/orders/items/${itemId}/status/`, { status });
      return res.data;
    } catch {
      return { id: itemId, quantity: 1, price: 0, status, comment: '' };
    }
  },
};
