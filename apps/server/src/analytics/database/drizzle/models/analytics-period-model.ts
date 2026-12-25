import type { AnalyticsPeriod } from '@balcato/core/analytics/domain/structures'
import { pgEnum } from 'drizzle-orm/pg-core'

export const analyticsPeriodModel = pgEnum('analytics_period', [
  'today',
  'last-7-days',
  'last-30-days',
  'last-90-days',
] as const satisfies readonly AnalyticsPeriod[])
