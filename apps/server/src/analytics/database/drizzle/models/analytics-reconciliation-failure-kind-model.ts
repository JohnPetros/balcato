import {
  AnalyticsReconciliationFailureKind,
  type AnalyticsReconciliationFailureKind as AnalyticsReconciliationFailureKindValue,
} from '@balcato/core/analytics/domain/structures'
import { pgEnum } from 'drizzle-orm/pg-core'

export const analyticsReconciliationFailureKindModel = pgEnum(
  'analytics_reconciliation_failure_kind',
  Object.values(AnalyticsReconciliationFailureKind) as [
    AnalyticsReconciliationFailureKindValue,
    ...AnalyticsReconciliationFailureKindValue[],
  ],
)
