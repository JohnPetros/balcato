import {
  SubscriptionCancellationReason,
  type SubscriptionCancellationReason as SubscriptionCancellationReasonValue,
} from '@balcato/core/billing/domain/structures'
import { pgEnum } from 'drizzle-orm/pg-core'

export const subscriptionCancellationReasonModel = pgEnum(
  'billing_subscription_cancellation_reason',
  Object.values(SubscriptionCancellationReason) as [
    SubscriptionCancellationReasonValue,
    ...SubscriptionCancellationReasonValue[],
  ],
)
