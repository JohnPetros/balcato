import { Module } from '@nestjs/common'

import { ANALYTICS_REPOSITORIES } from '@/analytics/constants'
import { AnalyticsSeeder } from '@/analytics/database/analytics-seeder'
import { DrizzleAnalyticsReconciliationFailuresRepository } from '@/analytics/database/drizzle/repositories'
import { SharedDatabaseModule } from '@/shared/database/drizzle/database.module'

@Module({
  imports: [SharedDatabaseModule],
  providers: [
    DrizzleAnalyticsReconciliationFailuresRepository,
    AnalyticsSeeder,
    {
      provide: ANALYTICS_REPOSITORIES.reconciliationFailures,
      useExisting: DrizzleAnalyticsReconciliationFailuresRepository,
    },
  ],
  exports: [ANALYTICS_REPOSITORIES.reconciliationFailures, AnalyticsSeeder],
})
export class AnalyticsDatabaseModule {}
