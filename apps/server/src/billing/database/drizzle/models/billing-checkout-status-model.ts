import {
  BillingCheckoutStatus,
  type BillingCheckoutStatus as BillingCheckoutStatusValue,
} from '@balcato/core/billing/domain/structures'
import { pgEnum } from 'drizzle-orm/pg-core'

export const billingCheckoutStatusModel = pgEnum(
  'billing_checkout_status',
  Object.values(BillingCheckoutStatus) as [
    BillingCheckoutStatusValue,
    ...BillingCheckoutStatusValue[],
  ],
)
