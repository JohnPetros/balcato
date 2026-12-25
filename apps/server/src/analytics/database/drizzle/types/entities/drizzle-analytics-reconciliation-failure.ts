import type { InferSelectModel } from 'drizzle-orm'

import type { analyticsReconciliationFailureModel } from '@/analytics/database/drizzle/models/analytics-reconciliation-failure-model'

export type DrizzleAnalyticsReconciliationFailure = InferSelectModel<
  typeof analyticsReconciliationFailureModel
>
