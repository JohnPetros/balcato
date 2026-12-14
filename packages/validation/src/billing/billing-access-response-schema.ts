import {
  BillingAccessLevel,
  BillingAccessPendingStatus,
  SubscriptionStatus,
} from '@balcato/core/billing/domain/structures'
import { z } from 'zod'

export const billingAccessResponseSchema = z.object({
  level: z.enum(BillingAccessLevel),
  status: z.union([z.enum(SubscriptionStatus), z.literal(BillingAccessPendingStatus)]),
})
