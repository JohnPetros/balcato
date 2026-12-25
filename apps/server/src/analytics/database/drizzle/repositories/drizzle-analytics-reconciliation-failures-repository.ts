import type {
  AnalyticsReconciliationFailure,
  AnalyticsReconciliationFailureCreate,
} from '@balcato/core/analytics/domain/entities'
import type { AnalyticsReconciliationFailuresRepository } from '@balcato/core/analytics/interfaces'
import { ServiceUnavailableError } from '@balcato/core/shared/domain/errors'
import { Injectable, Logger } from '@nestjs/common'
import { eq, sql } from 'drizzle-orm'

import { DrizzleAnalyticsReconciliationFailureMapper } from '@/analytics/database/drizzle/mappers'
import { analyticsReconciliationFailureModel } from '@/analytics/database/drizzle/models/analytics-reconciliation-failure-model'
import { DrizzleRepository } from '@/shared/database/drizzle/drizzle-repository'

@Injectable()
export class DrizzleAnalyticsReconciliationFailuresRepository
  extends DrizzleRepository
  implements AnalyticsReconciliationFailuresRepository
{
  private readonly logger = new Logger(
    DrizzleAnalyticsReconciliationFailuresRepository.name,
  )

  async addOccurrences(
    inputs: readonly AnalyticsReconciliationFailureCreate[],
  ): Promise<readonly AnalyticsReconciliationFailure[]> {
    if (inputs.length === 0) return []

    try {
      const records = await this.database
        .insert(analyticsReconciliationFailureModel)
        .values(
          inputs.map(({ detectedAt, ...input }) => ({
            ...input,
            firstDetectedAt: detectedAt,
            lastDetectedAt: detectedAt,
          })),
        )
        .onConflictDoUpdate({
          target: [
            analyticsReconciliationFailureModel.establishmentId,
            analyticsReconciliationFailureModel.period,
            analyticsReconciliationFailureModel.localDate,
            analyticsReconciliationFailureModel.kind,
          ],
          set: {
            periodStartAt: sql`excluded.period_start_at`,
            periodEndAt: sql`excluded.period_end_at`,
            expectedNetSalesCents: sql`excluded.expected_net_sales_cents`,
            actualNetSalesCents: sql`excluded.actual_net_sales_cents`,
            expectedValidOrders: sql`excluded.expected_valid_orders`,
            actualValidOrders: sql`excluded.actual_valid_orders`,
            occurrences: sql`${analyticsReconciliationFailureModel.occurrences} + 1`,
            lastDetectedAt: sql`greatest(${analyticsReconciliationFailureModel.lastDetectedAt}, excluded.last_detected_at)`,
          },
        })
        .returning()

      return records.map(DrizzleAnalyticsReconciliationFailureMapper.toDomain)
    } catch (error) {
      // The Drizzle message holds the query and its parameters, so only the class is logged.
      this.logger.error(
        `Analytics reconciliation recording failed: ${Object(error).constructor.name}`,
      )
      throw new ServiceUnavailableError(
        'O registro das falhas de conferência não está disponível.',
      )
    }
  }

  async findMany(
    establishmentId: string,
  ): Promise<readonly AnalyticsReconciliationFailure[]> {
    const records = await this.database
      .select()
      .from(analyticsReconciliationFailureModel)
      .where(eq(analyticsReconciliationFailureModel.establishmentId, establishmentId))
      .orderBy(
        analyticsReconciliationFailureModel.firstDetectedAt,
        analyticsReconciliationFailureModel.kind,
        analyticsReconciliationFailureModel.id,
      )

    return records.map(DrizzleAnalyticsReconciliationFailureMapper.toDomain)
  }

  async removeAll(): Promise<void> {
    await this.database.delete(analyticsReconciliationFailureModel)
  }
}
