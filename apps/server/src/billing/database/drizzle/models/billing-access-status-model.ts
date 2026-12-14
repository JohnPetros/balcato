import {
  BillingAccessPendingStatus,
  type BillingAccessStatus,
  SubscriptionStatus,
} from '@balcato/core/billing/domain/structures'
import { pgEnum } from 'drizzle-orm/pg-core'

const BILLING_ACCESS_STATUSES: BillingAccessStatus[] = [
  ...Object.values(SubscriptionStatus),
  BillingAccessPendingStatus,
]

export const billingAccessStatusModel = pgEnum(
  'billing_access_status',
  BILLING_ACCESS_STATUSES as [BillingAccessStatus, ...BillingAccessStatus[]],
)
