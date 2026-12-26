import type { AnalyticsPeriod } from '#analytics/domain/structures/analytics-period.ts'
import type { AnalyticsReconciliationFailureKind } from '#analytics/domain/structures/analytics-reconciliation-failure-kind.ts'
import type { Entity } from '#shared/domain/entities/entity.ts'

export type AnalyticsReconciliationFailure = Entity & {
  establishmentId: string
  period: AnalyticsPeriod
  localDate: string
  periodStartAt: Date
  periodEndAt: Date
  kind: AnalyticsReconciliationFailureKind
  expectedNetSalesCents: number
  actualNetSalesCents: number
  expectedValidOrders: number
  actualValidOrders: number
  occurrences: number
  firstDetectedAt: Date
  lastDetectedAt: Date
}
