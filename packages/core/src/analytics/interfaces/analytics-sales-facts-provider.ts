import type { AnalyticsInterval } from '#analytics/domain/structures/analytics-interval.ts'
import type { AnalyticsSalesFact } from '#analytics/domain/structures/analytics-sales-fact.ts'
import type { AnalyticsSalesSourceTotals } from '#analytics/domain/structures/analytics-sales-source-totals.ts'

export interface AnalyticsSalesFactsProvider {
  /**
   * Resolves with the selected period's totals computed by the source itself, in the same
   * snapshot as the batches, or null when that computation failed.
   */
  forEachBatch(
    input: {
      readonly establishmentId: string
      readonly selected: AnalyticsInterval
      readonly comparison: AnalyticsInterval
    },
    consume: (facts: readonly AnalyticsSalesFact[]) => Promise<void>,
  ): Promise<AnalyticsSalesSourceTotals | null>
}
