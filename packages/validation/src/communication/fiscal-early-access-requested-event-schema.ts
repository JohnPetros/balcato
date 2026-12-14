import {
  BillingAccessPendingStatus,
  SubscriptionStatus,
} from '@balcato/core/billing/domain/structures'
import { z } from 'zod'

import { fiscalMonthlySalesRangeSchema } from '../billing/fiscal-monthly-sales-range-schema.ts'
import { fiscalNfceIssuanceSchema } from '../billing/fiscal-nfce-issuance-schema.ts'

export const fiscalEarlyAccessRequestedEventSchema = z.strictObject({
  requestId: z.uuid(),
  establishmentId: z.uuid(),
  establishmentName: z.string().min(1),
  requestedByUserId: z.uuid(),
  requestedByName: z.string().min(1),
  requestedByEmail: z.email(),
  nfceIssuance: fiscalNfceIssuanceSchema,
  monthlySalesRange: fiscalMonthlySalesRangeSchema,
  whatsapp: z.string().optional(),
  comment: z.string().optional(),
  accessStatus: z.union([
    z.enum(SubscriptionStatus),
    z.literal(BillingAccessPendingStatus),
  ]),
  requestedAt: z.iso.datetime(),
})
