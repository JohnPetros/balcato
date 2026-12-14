import { createFileRoute } from '@tanstack/react-router'
import { subscriptionSearchSchema } from '@balcato/validation'

import { requireManagerMiddleware } from '@/middlewares/require-manager-middleware'
import { SubscriptionPage } from '@/ui/billing/widgets/pages/subscription-page'

export const Route = createFileRoute('/_authenticated/subscription/')({
  beforeLoad: requireManagerMiddleware,
  validateSearch: subscriptionSearchSchema,
  component: SubscriptionPage,
})
