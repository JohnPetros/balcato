import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  date,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

import { analyticsPeriodModel } from '@/analytics/database/drizzle/models/analytics-period-model'
import { analyticsReconciliationFailureKindModel } from '@/analytics/database/drizzle/models/analytics-reconciliation-failure-kind-model'

export const analyticsReconciliationFailureModel = pgTable(
  'analytics_reconciliation_failures',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    establishmentId: uuid('establishment_id').notNull(),
    period: analyticsPeriodModel('period').notNull(),
    localDate: date('local_date', { mode: 'string' }).notNull(),
    periodStartAt: timestamp('period_start_at', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    periodEndAt: timestamp('period_end_at', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    kind: analyticsReconciliationFailureKindModel('kind').notNull(),
    expectedNetSalesCents: bigint('expected_net_sales_cents', {
      mode: 'number',
    }).notNull(),
    actualNetSalesCents: bigint('actual_net_sales_cents', { mode: 'number' }).notNull(),
    expectedValidOrders: integer('expected_valid_orders').notNull(),
    actualValidOrders: integer('actual_valid_orders').notNull(),
    occurrences: integer('occurrences').notNull().default(1),
    firstDetectedAt: timestamp('first_detected_at', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    lastDetectedAt: timestamp('last_detected_at', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
  },
  (table) => [
    uniqueIndex('analytics_reconciliation_failures_detection_unique').on(
      table.establishmentId,
      table.period,
      table.localDate,
      table.kind,
    ),
    check(
      'analytics_reconciliation_failures_occurrences_positive',
      sql`${table.occurrences} > 0`,
    ),
    check(
      'analytics_reconciliation_failures_detection_order',
      sql`${table.lastDetectedAt} >= ${table.firstDetectedAt}`,
    ),
  ],
)
