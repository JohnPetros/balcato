import type { InferSelectModel } from 'drizzle-orm'

import type { fiscalEarlyAccessRequestModel } from '@/billing/database/drizzle/models/fiscal-early-access-request-model'

export type DrizzleFiscalEarlyAccessRequest = InferSelectModel<
  typeof fiscalEarlyAccessRequestModel
>
