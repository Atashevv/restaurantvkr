import client from './client';
import type { Category, MenuItem } from '../types/menu';

// Демо-данные для работы без бэкенда
const DEMO_CATEGORIES: Category[] = [
  { id: 'cat-1', name: 'Салаты', sort_order: 1, is_active: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 'cat-2', name: 'Супы', sort_order: 2, is_active: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 'cat-3', name: 'Основные блюда', sort_order: 3, is_active: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 'cat-4', name: 'Десерты', sort_order: 4, is_active: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 'cat-5', name: 'Напитки', sort_order: 5, is_active: true, created_at: '2026-01-01T00:00:00Z' },
];

const DEMO_ITEMS: MenuItem[] = [
  // Салаты
  { id: 'item-1', category: 'cat-1', category_name: 'Салаты', name: 'Цезарь с курицей', description: 'Романо, куриное филе, пармезан, гренки, соус цезарь', price: 520, cost: 180, image: null, is_active: true, sort_order: 1, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-2', category: 'cat-1', category_name: 'Салаты', name: 'Греческий салат', description: 'Огурцы, помидоры, перец, маслины, фета, оливковое масло', price: 420, cost: 140, image: null, is_active: true, sort_order: 2, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-3', category: 'cat-1', category_name: 'Салаты', name: 'Тёплый салат с говядиной', description: 'Говядина, микс салатов, черри, бальзамик', price: 680, cost: 250, image: null, is_active: true, sort_order: 3, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },

  // Супы
  { id: 'item-4', category: 'cat-2', category_name: 'Супы', name: 'Борщ', description: 'Классический борщ со сметаной и чесночными пампушками', price: 380, cost: 120, image: null, is_active: true, sort_order: 1, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-5', category: 'cat-2', category_name: 'Супы', name: 'Крем-суп грибной', description: 'Шампиньоны, сливки, трюфельное масло, гренки', price: 450, cost: 150, image: null, is_active: true, sort_order: 2, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-6', category: 'cat-2', category_name: 'Супы', name: 'Том-Ям', description: 'Тайский суп с креветками, грибами, кокосовым молоком', price: 580, cost: 200, image: null, is_active: true, sort_order: 3, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },

  // Основные блюда
  { id: 'item-7', category: 'cat-3', category_name: 'Основные блюда', name: 'Стейк Рибай', description: 'Мраморная говядина, 300г, на гриле, с картофелем', price: 1850, cost: 700, image: null, is_active: true, sort_order: 1, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-8', category: 'cat-3', category_name: 'Основные блюда', name: 'Лосось на гриле', description: 'Филе лосося, спаржа, лимонный соус', price: 1250, cost: 500, image: null, is_active: true, sort_order: 2, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-9', category: 'cat-3', category_name: 'Основные блюда', name: 'Паста Карбонара', description: 'Спагетти, бекон, яйцо, пармезан, чёрный перец', price: 580, cost: 180, image: null, is_active: true, sort_order: 3, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-10', category: 'cat-3', category_name: 'Основные блюда', name: 'Бургер Классик', description: 'Говяжья котлета, чеддер, помидор, лук, соус', price: 650, cost: 220, image: null, is_active: true, sort_order: 4, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },

  // Десерты
  { id: 'item-11', category: 'cat-4', category_name: 'Десерты', name: 'Тирамису', description: 'Классический итальянский десерт с маскарпоне', price: 480, cost: 150, image: null, is_active: true, sort_order: 1, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-12', category: 'cat-4', category_name: 'Десерты', name: 'Чизкейк Нью-Йорк', description: 'Сливочный чизкейк с ягодным соусом', price: 450, cost: 140, image: null, is_active: true, sort_order: 2, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },

  // Напитки
  { id: 'item-13', category: 'cat-5', category_name: 'Напитки', name: 'Капучино', description: 'Эспрессо, молоко, молочная пена', price: 280, cost: 60, image: null, is_active: true, sort_order: 1, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-14', category: 'cat-5', category_name: 'Напитки', name: 'Свежевыжатый апельсин', description: 'Свежие апельсины, 300мл', price: 350, cost: 100, image: null, is_active: true, sort_order: 2, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
  { id: 'item-15', category: 'cat-5', category_name: 'Напитки', name: 'Морс клюквенный', description: 'Домашний клюквенный морс, 400мл', price: 220, cost: 50, image: null, is_active: true, sort_order: 3, modifier_groups: [], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' },
];

export const menuApi = {
  getCategories: async (): Promise<Category[]> => {
    try {
      const res = await client.get('/menu/categories/');
      return Array.isArray(res.data) ? res.data : res.data.results || [];
    } catch {
      console.warn('⚠️ Бэкенд недоступен — используются демо-категории');
      return DEMO_CATEGORIES;
    }
  },

  getItems: async (categoryId?: string): Promise<MenuItem[]> => {
    try {
      const params = categoryId ? { category: categoryId } : {};
      const res = await client.get('/menu/items/', { params });
      return Array.isArray(res.data) ? res.data : res.data.results || [];
    } catch {
      console.warn('⚠️ Бэкенд недоступен — используются демо-блюда');
      if (categoryId) {
        return DEMO_ITEMS.filter(item => item.category === categoryId);
      }
      return DEMO_ITEMS;
    }
  },

  createItem: async (data: FormData): Promise<MenuItem> => {
    try {
      const res = await client.post('/menu/items/', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    } catch {
      // Демо: создаём локально
      const newItem: MenuItem = {
        id: `item-demo-${Date.now()}`,
        category: data.get('category') as string || 'cat-1',
        category_name: DEMO_CATEGORIES.find(c => c.id === data.get('category'))?.name || 'Салаты',
        name: data.get('name') as string || 'Новое блюдо',
        description: data.get('description') as string || '',
        price: Number(data.get('price')) || 0,
        cost: Number(data.get('cost')) || null,
        image: null,
        is_active: true,
        sort_order: DEMO_ITEMS.length + 1,
        modifier_groups: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      DEMO_ITEMS.push(newItem);
      return newItem;
    }
  },

  updateItem: async (id: string, data: FormData): Promise<MenuItem> => {
    try {
      const res = await client.patch(`/menu/items/${id}/`, data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    } catch {
      const idx = DEMO_ITEMS.findIndex(i => i.id === id);
      if (idx !== -1) {
        const updates: Partial<MenuItem> = {};
        if (data.get('name')) updates.name = data.get('name') as string;
        if (data.get('price')) updates.price = Number(data.get('price'));
        if (data.get('description')) updates.description = data.get('description') as string;
        DEMO_ITEMS[idx] = { ...DEMO_ITEMS[idx], ...updates, updated_at: new Date().toISOString() };
        return DEMO_ITEMS[idx];
      }
      throw new Error('Item not found');
    }
  },
};
