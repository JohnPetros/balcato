import type { AnalyticsReconciliationFailure } from '#analytics/domain/entities/analytics-reconciliation-failure.ts'
import type { AnalyticsReconciliationFailureCreate } from '#analytics/domain/entities/analytics-reconciliation-failure-create.ts'

export interface AnalyticsReconciliationFailuresRepository {
  /**
   * Atomically adds one occurrence per input to its key (establishment, period, local date
   * and kind). The first occurrence creates the record. Requires at least one input, and keys
   * must not repeat in one call.
   */
  addOccurrences(
    inputs: readonly AnalyticsReconciliationFailureCreate[],
  ): Promise<readonly AnalyticsReconciliationFailure[]>
  findMany(establishmentId: string): Promise<readonly AnalyticsReconciliationFailure[]>
  removeAll(): Promise<void>
}
