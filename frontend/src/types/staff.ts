export interface Role {
  id: string;
  name: string;
  display_name?: string;
  permissions: Record<string, any>;
}

export interface Employee {
  id: string;
  role: string;
  role_name?: string;
  first_name: string;
  last_name: string;
  phone: string;
  hourly_rate: string | number;
  is_active: boolean;
  created_at: string;
}

export interface Shift {
  id: string;
  employee: string;
  employee_name?: string;
  start_time: string;
  end_time: string | null;
  hours_worked: number | null;
  note: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  is_active: boolean;
  role?: string;
  employee_id?: string;
  employee?: Employee;
}

export interface EmployeeKPI {
  total_orders: number;
  total_revenue: string;
  avg_check: string;
  total_tips: string;
  hours_worked: string;
  revenue_per_hour: string;
}
