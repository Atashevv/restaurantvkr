import client from '../../../api/client';

// ---------- Types ----------

export interface Discount {
  id: string;
  name: string;
  type: 'percent' | 'fixed' | 'combo';
  type_display: string;
  value: number;
  min_order_sum: number;
  is_active: boolean;
  valid_from: string | null;
  valid_until: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  order: string;
  order_number: string;
  amount: number;
  method: 'cash' | 'card' | 'qr';
  method_display: string;
  discount: string | null;
  discount_name: string | null;
  cashier: string | null;
  cashier_name: string | null;
  paid_at: string;
}

export interface Expense {
  id: string;
  category: string;
  category_display: string;
  amount: number;
  description: string;
  date: string;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
}

export interface FinanceSummary {
  total_revenue: number;
  total_orders: number;
  avg_check: number;
  total_expenses: number;
  total_salary: number;
  manual_expenses: number;
  net_profit: number;
  payment_split: Record<string, number>;
  daily_revenue: { date: string; revenue: number; orders: number }[];
}

export interface PLReport {
  period_from: string;
  period_to: string;
  total_revenue: number;
  total_expenses: number;
  total_salary: number;
  manual_expenses: number;
  gross_profit: number;
  expense_breakdown: { category: string; category_display: string; total: number; count: number }[];
  salary_details: SalaryEmployee[];
  revenue_by_day: { day: string; total: number }[];
  expenses_by_day: { date: string; total: number }[];
}

export interface SalaryEmployee {
  employee_id: string;
  employee_name: string;
  role: string;
  hourly_rate: number;
  total_hours: number;
  shift_count: number;
  salary: number;
}

export interface SalaryReport {
  period_from: string;
  period_to: string;
  total_salary: number;
  employees: SalaryEmployee[];
}

// ---------- API ----------

export const financeApi = {
  // Сводка
  getSummary: async (from?: string, to?: string): Promise<FinanceSummary> => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await client.get('/finance/summary/', { params });
    return res.data;
  },

  // P&L
  getPL: async (from?: string, to?: string): Promise<PLReport> => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await client.get('/finance/pl/', { params });
    return res.data;
  },

  // Платежи
  getPayments: async (params?: Record<string, string>): Promise<Payment[]> => {
    const res = await client.get('/finance/payments/', { params });
    return Array.isArray(res.data) ? res.data : res.data.results || [];
  },

  createPayment: async (data: Partial<Payment>): Promise<Payment> => {
    const res = await client.post('/finance/payments/', data);
    return res.data;
  },

  // Расходы
  getExpenses: async (params?: Record<string, string>): Promise<Expense[]> => {
    const res = await client.get('/finance/expenses/', { params });
    return Array.isArray(res.data) ? res.data : res.data.results || [];
  },

  createExpense: async (data: Partial<Expense>): Promise<Expense> => {
    const res = await client.post('/finance/expenses/', data);
    return res.data;
  },

  updateExpense: async (id: string, data: Partial<Expense>): Promise<Expense> => {
    const res = await client.patch(`/finance/expenses/${id}/`, data);
    return res.data;
  },

  deleteExpense: async (id: string): Promise<void> => {
    await client.delete(`/finance/expenses/${id}/`);
  },

  // Скидки
  getDiscounts: async (): Promise<Discount[]> => {
    const res = await client.get('/finance/discounts/');
    return Array.isArray(res.data) ? res.data : res.data.results || [];
  },

  createDiscount: async (data: Partial<Discount>): Promise<Discount> => {
    const res = await client.post('/finance/discounts/', data);
    return res.data;
  },

  updateDiscount: async (id: string, data: Partial<Discount>): Promise<Discount> => {
    const res = await client.patch(`/finance/discounts/${id}/`, data);
    return res.data;
  },

  deleteDiscount: async (id: string): Promise<void> => {
    await client.delete(`/finance/discounts/${id}/`);
  },

  // Зарплаты
  getSalary: async (from?: string, to?: string): Promise<SalaryReport> => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await client.get('/finance/salary/', { params });
    return res.data;
  },
};
