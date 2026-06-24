import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { menuApi } from '../../../api/menu';

export const useMenuCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: menuApi.getCategories,
    staleTime: 5 * 60 * 1000,
  });
};

export const useMenuItems = (categoryId?: string) => {
  return useQuery({
    queryKey: ['menuItems', categoryId],
    queryFn: () => menuApi.getItems(categoryId),
    staleTime: 5 * 60 * 1000,
  });
};

export const useCreateMenuItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: menuApi.createItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menuItems'] });
    },
  });
};

export const useUpdateMenuItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: FormData }) => menuApi.updateItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menuItems'] });
    },
  });
};
