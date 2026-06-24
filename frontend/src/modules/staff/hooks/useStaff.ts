import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { staffApi } from '../api/staff';
import type { Employee } from '../../../types/staff';

export const useEmployees = () => {
  return useQuery({
    queryKey: ['employees'],
    queryFn: staffApi.getEmployees,
  });
};

export const useEmployee = (id?: string) => {
  return useQuery({
    queryKey: ['employees', id],
    queryFn: () => staffApi.getEmployee(id!),
    enabled: !!id,
  });
};

export const useEmployeeKPI = (id?: string) => {
  return useQuery({
    queryKey: ['employees', id, 'kpi'],
    queryFn: () => staffApi.getEmployeeKPI(id!),
    enabled: !!id,
  });
};

export const useRoles = () => {
  return useQuery({
    queryKey: ['roles'],
    queryFn: staffApi.getRoles,
  });
};

export const useStaffMutations = () => {
  const queryClient = useQueryClient();

  const createEmployee = useMutation({
    mutationFn: staffApi.createEmployee,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });

  const updateEmployee = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Employee> }) =>
      staffApi.updateEmployee(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      queryClient.invalidateQueries({ queryKey: ['employees', variables.id] });
    },
  });

  const deactivateEmployee = useMutation({
    mutationFn: (id: string) => staffApi.deactivateEmployee(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
    },
  });

  return { createEmployee, updateEmployee, deactivateEmployee };
};

export const useShifts = (params?: { employee?: string; date?: string }) => {
  return useQuery({
    queryKey: ['shifts', params],
    queryFn: () => staffApi.getShifts(params),
  });
};

export const useShiftMutations = () => {
  const queryClient = useQueryClient();

  const startShift = useMutation({
    mutationFn: staffApi.startShift,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
    },
  });

  const endShift = useMutation({
    mutationFn: staffApi.endShift,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shifts'] });
    },
  });

  return { startShift, endShift };
};
