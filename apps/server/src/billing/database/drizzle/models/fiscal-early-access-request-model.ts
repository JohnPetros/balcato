import { pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

import { billingAccessStatusModel } from '@/billing/database/drizzle/models/billing-access-status-model'
import { fiscalMonthlySalesRangeModel } from '@/billing/database/drizzle/models/fiscal-monthly-sales-range-model'
import { fiscalNfceIssuanceModel } from '@/billing/database/drizzle/models/fiscal-nfce-issuance-model'

export const fiscalEarlyAccessRequestModel = pgTable(
  'billing_fiscal_early_access_requests',
  {
    id: uuid('id').primaryKey(),
    establishmentId: uuid('establishment_id').notNull(),
    requestedByUserId: uuid('requested_by_user_id').notNull(),
    requestedByName: text('requested_by_name').notNull(),
    nfceIssuance: fiscalNfceIssuanceModel('nfce_issuance').notNull(),
    monthlySalesRange: fiscalMonthlySalesRangeModel('monthly_sales_range').notNull(),
    whatsapp: text('whatsapp'),
    comment: text('comment'),
    accessStatus: billingAccessStatusModel('access_status').notNull(),
    requestedAt: timestamp('requested_at', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('billing_fiscal_early_access_requests_establishment_unique').on(
      table.establishmentId,
    ),
  ],
)
