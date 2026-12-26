import type { AnalyticsReconciliationFailure } from '#analytics/domain/entities/analytics-reconciliation-failure.ts'

export type AnalyticsReconciliationFailureCreate = Omit<
  AnalyticsReconciliationFailure,
  'id' | 'occurrences' | 'firstDetectedAt' | 'lastDetectedAt'
> & { detectedAt: Date }
