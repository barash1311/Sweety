import { useQuery } from '@tanstack/react-query';
import { reportsApi } from '../api/reportsApi.js';
import { queryKeys } from '../api/queryClient.js';

export function useReports(date) {
  return useQuery({
    queryKey: queryKeys.reportsSummary(date),
    queryFn: () => reportsApi.getSummary(date),
    enabled: Boolean(date),
  });
}

export function useTrends(month) {
  return useQuery({
    queryKey: queryKeys.trendsMonth(month),
    queryFn: () => reportsApi.getTrends(month),
    enabled: Boolean(month),
  });
}
