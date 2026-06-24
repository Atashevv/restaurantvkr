export interface Modifier {
  id: string;
  name: string;
  price_delta: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  is_required: boolean;
  multi_select: boolean;
  options: Modifier[];
}

export interface Category {
  id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
}

export interface MenuItem {
  id: string;
  category: string;
  category_name: string;
  name: string;
  description: string;
  price: number;
  cost: number | null;
  image: string | null;
  is_active: boolean;
  sort_order: number;
  modifier_groups: ModifierGroup[];
  created_at: string;
  updated_at: string;
}
