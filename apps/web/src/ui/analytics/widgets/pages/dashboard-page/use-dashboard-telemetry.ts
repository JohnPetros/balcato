import { useEffect, useRef } from 'react'
import type {
  AnalyticsPeriod,
  SalesAnalytics,
} from '@balcato/core/analytics/domain/structures'
import type {
  ProductTelemetryDashboardDrillDown,
  ProductTelemetryProvider,
} from '@balcato/core/shared/interfaces'

import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'

type RecordObservation = ProductTelemetryProvider['recordDashboardObservation']

type SourceCondition = 'dashboard_source_unavailable' | 'dashboard_stale_data_presented'

type SourceState = {
  data: unknown
  error: unknown
  lastResponseAt: number
}

export type UseDashboardTelemetryProps = {
  period: AnalyticsPeriod
  sales: SourceState & { data: SalesAnalytics | undefined }
  stock: SourceState
}

export function useDashboardTelemetry({
  period,
  sales,
  stock,
}: UseDashboardTelemetryProps) {
  const { recordDashboardObservation } = useAnalyticsContext()
  useSourceObservation('sales', sales, recordDashboardObservation)
  useSourceObservation('stock', stock, recordDashboardObservation)
  useMissingCostCoverageObservation(period, sales.data, recordDashboardObservation)

  function recordPeriodChange(nextPeriod: AnalyticsPeriod) {
    recordDashboardObservation({
      event: 'dashboard_period_changed',
      period: nextPeriod,
    })
  }

  function recordRefresh() {
    recordDashboardObservation({ event: 'dashboard_refreshed', period })
  }

  function recordCoverageOpened() {
    recordDashboardObservation({ event: 'dashboard_cost_coverage_opened', period })
  }

  function recordDrillDown(drillDown: ProductTelemetryDashboardDrillDown) {
    recordDashboardObservation({ event: 'dashboard_drill_down_selected', ...drillDown })
  }

  return { recordPeriodChange, recordRefresh, recordCoverageOpened, recordDrillDown }
}

/** Counts each failure condition once until a later response shows the source recovered. */
function useSourceObservation(
  source: 'sales' | 'stock',
  { data, error, lastResponseAt }: SourceState,
  recordDashboardObservation: RecordObservation,
): void {
  const recordedAtRef = useRef(new Map<SourceCondition, number>())

  useEffect(() => {
    forgetRecoveredConditions(recordedAtRef.current, lastResponseAt)
    if (!error) return
    const event =
      data === undefined
        ? 'dashboard_source_unavailable'
        : 'dashboard_stale_data_presented'
    if (recordedAtRef.current.has(event)) return
    recordedAtRef.current.set(event, Date.now())
    recordDashboardObservation({ event, source })
  }, [data, error, lastResponseAt, recordDashboardObservation, source])
}

function forgetRecoveredConditions(
  recordedAt: Map<SourceCondition, number>,
  lastResponseAt: number,
): void {
  for (const [condition, time] of recordedAt) {
    if (lastResponseAt > time) recordedAt.delete(condition)
  }
}

function useMissingCostCoverageObservation(
  period: AnalyticsPeriod,
  analytics: SalesAnalytics | undefined,
  recordDashboardObservation: RecordObservation,
): void {
  const recordedPeriodsRef = useRef(new Set<AnalyticsPeriod>())

  useEffect(() => {
    if (!hasMissingCostCoverage(analytics)) return
    if (recordedPeriodsRef.current.has(period)) return
    recordedPeriodsRef.current.add(period)
    recordDashboardObservation({ event: 'dashboard_cost_coverage_missing', period })
  }, [analytics, period, recordDashboardObservation])
}

function hasMissingCostCoverage(analytics: SalesAnalytics | undefined): boolean {
  if (!analytics) return false
  const { uncoveredNetSalesCents, affectedProducts } = analytics.margin
  return uncoveredNetSalesCents > 0 || affectedProducts.length > 0
}
