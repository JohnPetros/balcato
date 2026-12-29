import type { AnalyticsReconciliationFailure } from '@balcato/core/analytics/domain/entities'

import type { DrizzleAnalyticsReconciliationFailure } from '@/analytics/database/drizzle/types/entities'

export class DrizzleAnalyticsReconciliationFailureMapper {
  static toDomain(
    record: DrizzleAnalyticsReconciliationFailure,
  ): AnalyticsReconciliationFailure {
    return {
      id: record.id,
      establishmentId: record.establishmentId,
      period: record.period,
      localDate: record.localDate,
      periodStartAt: record.periodStartAt,
      periodEndAt: record.periodEndAt,
      kind: record.kind,
      expectedNetSalesCents: record.expectedNetSalesCents,
      actualNetSalesCents: record.actualNetSalesCents,
      expectedValidOrders: record.expectedValidOrders,
      actualValidOrders: record.actualValidOrders,
      occurrences: record.occurrences,
      firstDetectedAt: record.firstDetectedAt,
      lastDetectedAt: record.lastDetectedAt,
    }
  }
}
