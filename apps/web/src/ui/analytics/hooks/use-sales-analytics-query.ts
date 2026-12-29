import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'
import type { AnalyticsPeriod } from '@balcato/core/analytics/domain/structures'

export const useSalesAnalyticsQuery = (period: AnalyticsPeriod) => {
  const { analyticsService } = useRestContext()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['analytics', 'sales', period],
    queryFn: async () => {
      const response = await analyticsService.getSales(period)
      if (!response.isSuccessful) response.throwError()
      return response.body
    },
    staleTime: 5 * 60 * 1000,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  })
  // A period that answered after the Manager left it still shows the source recovered.
  const lastResponseAt = Math.max(
    query.dataUpdatedAt,
    ...queryClient
      .getQueryCache()
      .findAll({ queryKey: ['analytics', 'sales'] })
      .map(({ state }) => state.dataUpdatedAt),
  )
  return {
    data: query.data,
    error: query.error,
    isLoading: query.isLoading,
    isRefreshing: query.isFetching && Boolean(query.data),
    isStale: Boolean(query.error && query.data),
    lastResponseAt,
    refetch: query.refetch,
  }
}
