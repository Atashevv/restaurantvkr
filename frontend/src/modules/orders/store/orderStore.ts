import { create } from 'zustand';

interface DraftOrderItem {
  item_id: string;
  name: string;
  price: number;
  quantity: number;
}

interface OrderStore {
  draftOrder: DraftOrderItem[];
  selectedTableId: string | null;
  setTable: (id: string | null) => void;
  addItem: (item: DraftOrderItem) => void;
  removeItem: (itemId: string) => void;
  clearDraft: () => void;
}

export const useOrderStore = create<OrderStore>((set) => ({
  draftOrder: [],
  selectedTableId: null,

  setTable: (id) => set({ selectedTableId: id }),

  addItem: (item) =>
    set((state) => {
      const existing = state.draftOrder.find((i) => i.item_id === item.item_id);
      if (existing) {
        return {
          draftOrder: state.draftOrder.map((i) =>
            i.item_id === item.item_id
              ? { ...i, quantity: i.quantity + item.quantity }
              : i
          ),
        };
      }
      return { draftOrder: [...state.draftOrder, item] };
    }),

  removeItem: (itemId) =>
    set((state) => ({
      draftOrder: state.draftOrder.filter((i) => i.item_id !== itemId),
    })),

  clearDraft: () => set({ draftOrder: [], selectedTableId: null }),
}));
