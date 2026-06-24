import client from '../../../api/client';

// ---------- Types ----------

export interface SalesData {
  period: string;
  revenue: number;
  orders: number;
  avg_check: number;
  guests: number;
}

export interface SalesResponse {
  period_from: string;
  period_to: string;
  group_by: string;
  total_revenue: number;
  total_orders: number;
  avg_check: number;
  total_guests: number;
  data: SalesData[];
}

export interface ABCItem {
  name: string;
  item_id: string;
  total_revenue: number;
  total_qty: number;
  order_count: number;
  revenue_pct: number;
  cumulative_pct: number;
  category: 'A' | 'B' | 'C';
}

export interface ABCResponse {
  period_from: string;
  period_to: string;
  total_revenue: number;
  total_items: number;
  summary: {
    A: { count: number; revenue: number };
    B: { count: number; revenue: number };
    C: { count: number; revenue: number };
  };
  items: ABCItem[];
}

export interface TopItem {
  name: string;
  item_id: string;
  total_revenue: number;
  total_qty: number;
  avg_price: number;
}

export interface TopItemsResponse {
  period_from: string;
  period_to: string;
  sort_by: string;
  items: TopItem[];
}

export interface HourlyData {
  hour: number;
  label: string;
  revenue: number;
  orders: number;
  avg_check: number;
}

export interface HourlyResponse {
  period_from: string;
  period_to: string;
  peak_hour: string;
  peak_orders: number;
  data: HourlyData[];
}

export interface StaffKPI {
  employee_id: string;
  employee_name: string;
  role: string;
  total_orders: number;
  total_revenue: number;
  avg_check: number;
  total_hours: number;
  shift_count: number;
  revenue_per_hour: number;
}

export interface StaffKPIResponse {
  period_from: string;
  period_to: string;
  employees: StaffKPI[];
}

// ---------- API ----------

export const analyticsApi = {
  getSales: async (from?: string, to?: string, groupBy = 'day'): Promise<SalesResponse> => {
    const params: Record<string, string> = { group_by: groupBy };
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await client.get('/analytics/sales/', { params });
    return res.data;
  },

  getABC: async (from?: string, to?: string): Promise<ABCResponse> => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await client.get('/analytics/abc/', { params });
    return res.data;
  },

  getTopItems: async (from?: string, to?: string, limit = 10, sort = 'revenue'): Promise<TopItemsResponse> => {
    const params: Record<string, string> = { limit: String(limit), sort };
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await client.get('/analytics/top-items/', { params });
    return res.data;
  },

  getHourly: async (from?: string, to?: string): Promise<HourlyResponse> => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await client.get('/analytics/hourly/', { params });
    return res.data;
  },

  getStaffKPI: async (from?: string, to?: string): Promise<StaffKPIResponse> => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const res = await client.get('/analytics/staff-kpi/', { params });
    return res.data;
  },
};
