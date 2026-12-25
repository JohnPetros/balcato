import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'

import { useFormatDate } from '@/ui/shared/hooks/use-format-date'

export type UseDashboardUpdateStatusProps = {
  analytics: SalesAnalytics | undefined
  isLoading: boolean
}

export function useDashboardUpdateStatus({
  analytics,
  isLoading,
}: UseDashboardUpdateStatusProps) {
  const formatDate = useFormatDate()

  if (!analytics) {
    return {
      status: isLoading ? ('loading' as const) : ('never-updated' as const),
      label: undefined,
    }
  }

  const { timeZone } = analytics.selected
  const calendarDayOptions = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone,
  } as const
  const isToday =
    formatDate(analytics.updatedAt, calendarDayOptions) ===
    formatDate(new Date(), calendarDayOptions)
  const day = isToday
    ? 'hoje'
    : `em ${formatDate(analytics.updatedAt, { day: '2-digit', month: 'short', timeZone })}`
  const time = formatDate(analytics.updatedAt, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  })

  return { status: 'updated' as const, label: `Atualizado ${day} às ${time}` }
}
