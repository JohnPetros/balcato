import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'

import { useFormatUpdateMoment } from '@/ui/shared/hooks/use-format-update-moment'

export type UseDashboardUpdateStatusProps = {
  analytics: SalesAnalytics | undefined
  isLoading: boolean
}

export function useDashboardUpdateStatus({
  analytics,
  isLoading,
}: UseDashboardUpdateStatusProps) {
  const formatUpdateMoment = useFormatUpdateMoment()

  if (!analytics) {
    return {
      status: isLoading ? ('loading' as const) : ('never-updated' as const),
      label: undefined,
    }
  }

  const moment = formatUpdateMoment(analytics.updatedAt, analytics.selected.timeZone)

  return { status: 'updated' as const, label: `Atualizado ${moment}` }
}
