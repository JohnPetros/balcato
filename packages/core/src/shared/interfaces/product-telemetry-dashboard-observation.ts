import type { AnalyticsPeriod } from '#analytics/domain/structures/analytics-period.ts'
import type { ProductTelemetryDashboardDrillDown } from '#shared/interfaces/product-telemetry-dashboard-drill-down.ts'

type PeriodObservation = {
  event:
    | 'dashboard_period_changed'
    | 'dashboard_refreshed'
    | 'dashboard_cost_coverage_opened'
    | 'dashboard_cost_coverage_missing'
  period: AnalyticsPeriod
}

type SourceObservation = {
  event: 'dashboard_source_unavailable' | 'dashboard_stale_data_presented'
  source: 'sales' | 'stock'
}

export type ProductTelemetryDashboardObservation =
  | PeriodObservation
  | SourceObservation
  | ({ event: 'dashboard_drill_down_selected' } & ProductTelemetryDashboardDrillDown)
