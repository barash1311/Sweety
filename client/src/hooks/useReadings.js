import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { readingsApi } from '../api/readingsApi.js';
import { queryKeys } from '../api/queryClient.js';

export function useReadingsList(params) {
  return useQuery({
    queryKey: queryKeys.readingsList(params),
    queryFn: () => readingsApi.list(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useReadingMutations() {
  const queryClient = useQueryClient();

  const invalidateRelated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.readings }),
      queryClient.invalidateQueries({ queryKey: queryKeys.reports }),
      queryClient.invalidateQueries({ queryKey: queryKeys.trends }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: readingsApi.create,
    onSuccess: invalidateRelated,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => readingsApi.update(id, payload),
    onSuccess: invalidateRelated,
  });

  const deleteMutation = useMutation({
    mutationFn: readingsApi.remove,
    onSuccess: invalidateRelated,
  });

  return {
    createReading: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateReading: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteReading: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
