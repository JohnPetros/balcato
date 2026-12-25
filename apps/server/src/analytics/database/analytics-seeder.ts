import type { AnalyticsReconciliationFailuresRepository } from '@balcato/core/analytics/interfaces'
import { Inject, Injectable } from '@nestjs/common'

import { ANALYTICS_REPOSITORIES } from '@/analytics/constants'

@Injectable()
export class AnalyticsSeeder {
  constructor(
    @Inject(ANALYTICS_REPOSITORIES.reconciliationFailures)
    private readonly reconciliationFailuresRepository: AnalyticsReconciliationFailuresRepository,
  ) {}

  async clear(): Promise<void> {
    await this.reconciliationFailuresRepository.removeAll()
  }

  async run(): Promise<void> {
    // Failures are only detected at runtime, so there are no development records to insert.
  }
}
