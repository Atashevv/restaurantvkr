import api from '../../../api/client';
import type { Employee, Role, Shift, User, EmployeeKPI } from '../../../types/staff';

// Демо-данные для работы без бэкенда
const DEMO_ROLES: Role[] = [
  { id: 'role-admin', name: 'admin', display_name: 'Администратор', permissions: { all: true } },
  { id: 'role-manager', name: 'manager', display_name: 'Менеджер', permissions: { manage_staff: true, manage_orders: true } },
  { id: 'role-waiter', name: 'waiter', display_name: 'Официант', permissions: { create_orders: true } },
  { id: 'role-cashier', name: 'cashier', display_name: 'Кассир', permissions: { process_payments: true } },
  { id: 'role-cook', name: 'cook', display_name: 'Повар', permissions: { view_orders: true } },
];

const DEMO_EMPLOYEES: Employee[] = [
  { id: 'emp-001', role: 'role-admin', role_name: 'Администратор', first_name: 'Админ', last_name: 'Системы', phone: '+7 900 111-11-11', hourly_rate: 500, is_active: true, created_at: '2026-01-01T00:00:00Z' },
  { id: 'emp-002', role: 'role-waiter', role_name: 'Официант', first_name: 'Алексей', last_name: 'Иванов', phone: '+7 900 222-22-22', hourly_rate: 250, is_active: true, created_at: '2026-02-01T00:00:00Z' },
  { id: 'emp-003', role: 'role-cook', role_name: 'Повар', first_name: 'Мария', last_name: 'Петрова', phone: '+7 900 333-33-33', hourly_rate: 300, is_active: true, created_at: '2026-02-15T00:00:00Z' },
  { id: 'emp-004', role: 'role-waiter', role_name: 'Официант', first_name: 'Дмитрий', last_name: 'Козлов', phone: '+7 900 444-44-44', hourly_rate: 250, is_active: true, created_at: '2026-03-01T00:00:00Z' },
  { id: 'emp-005', role: 'role-cashier', role_name: 'Кассир', first_name: 'Елена', last_name: 'Смирнова', phone: '+7 900 555-55-55', hourly_rate: 280, is_active: true, created_at: '2026-03-10T00:00:00Z' },
];

export const staffApi = {
  // Auth
  getMe: () => api.get<User>('/staff/me/').then((res) => res.data),

  // Employees
  getEmployees: async (): Promise<Employee[]> => {
    try {
      const res = await api.get<Employee[]>('/staff/employees/');
      const data = res.data;
      return Array.isArray(data) ? data : (data as any).results || [];
    } catch {
      console.warn('⚠️ Бэкенд недоступен — используются демо-сотрудники');
      return DEMO_EMPLOYEES;
    }
  },

  getEmployee: async (id: string): Promise<Employee & { shifts: Shift[] }> => {
    try {
      const res = await api.get<Employee & { shifts: Shift[] }>(`/staff/employees/${id}/`);
      return res.data;
    } catch {
      const emp = DEMO_EMPLOYEES.find(e => e.id === id);
      if (emp) return { ...emp, shifts: [] };
      throw new Error('Employee not found');
    }
  },

  createEmployee: async (data: Partial<Employee>): Promise<Employee> => {
    try {
      const res = await api.post<Employee>('/staff/employees/', data);
      return res.data;
    } catch {
      // Демо: создаём локально
      const newEmp: Employee = {
        id: `emp-demo-${Date.now()}`,
        role: data.role || '',
        role_name: DEMO_ROLES.find(r => r.id === data.role)?.name || 'waiter',
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        phone: data.phone || '',
        hourly_rate: data.hourly_rate || 200,
        is_active: data.is_active ?? true,
        created_at: new Date().toISOString(),
      };
      DEMO_EMPLOYEES.push(newEmp);
      return newEmp;
    }
  },

  updateEmployee: async (id: string, data: Partial<Employee>): Promise<Employee> => {
    try {
      const res = await api.patch<Employee>(`/staff/employees/${id}/`, data);
      return res.data;
    } catch {
      const idx = DEMO_EMPLOYEES.findIndex(e => e.id === id);
      if (idx !== -1) {
        DEMO_EMPLOYEES[idx] = { ...DEMO_EMPLOYEES[idx], ...data };
        return DEMO_EMPLOYEES[idx];
      }
      throw new Error('Employee not found');
    }
  },

  deactivateEmployee: async (id: string) => {
    try {
      return await api.delete(`/staff/employees/${id}/`);
    } catch {
      const idx = DEMO_EMPLOYEES.findIndex(e => e.id === id);
      if (idx !== -1) DEMO_EMPLOYEES[idx].is_active = false;
    }
  },

  getEmployeeKPI: async (id: string): Promise<EmployeeKPI> => {
    try {
      const res = await api.get<EmployeeKPI>(`/staff/employees/${id}/kpi/`);
      return res.data;
    } catch {
      return {
        total_orders: 42,
        total_revenue: '156800.00',
        avg_check: '3733.33',
        total_tips: '15680.00',
        hours_worked: '320.50',
        revenue_per_hour: '489.24',
      };
    }
  },

  // Roles
  getRoles: async (): Promise<Role[]> => {
    try {
      const res = await api.get<Role[]>('/staff/roles/');
      const data = res.data;
      return Array.isArray(data) ? data : (data as any).results || [];
    } catch {
      console.warn('⚠️ Бэкенд недоступен — используются демо-роли');
      return DEMO_ROLES;
    }
  },

  // Shifts
  getShifts: async (params?: { employee?: string; date?: string }): Promise<Shift[]> => {
    try {
      const res = await api.get<Shift[]>('/staff/shifts/', { params });
      const data = res.data;
      return Array.isArray(data) ? data : (data as any).results || [];
    } catch {
      return [];
    }
  },

  startShift: async (): Promise<Shift> => {
    try {
      const res = await api.post<Shift>('/staff/shifts/start_shift/');
      return res.data;
    } catch {
      // Демо-смена
      return {
        id: `shift-demo-${Date.now()}`,
        employee: 'demo-emp-001',
        employee_name: 'Админ Системы',
        start_time: new Date().toISOString(),
        end_time: null,
        hours_worked: null,
        note: '',
      };
    }
  },

  endShift: async (): Promise<Shift> => {
    try {
      const res = await api.post<Shift>('/staff/shifts/end_shift/');
      return res.data;
    } catch {
      return {
        id: `shift-demo-${Date.now()}`,
        employee: 'demo-emp-001',
        employee_name: 'Админ Системы',
        start_time: new Date(Date.now() - 8 * 3600000).toISOString(),
        end_time: new Date().toISOString(),
        hours_worked: 8,
        note: '',
      };
    }
  },
};
