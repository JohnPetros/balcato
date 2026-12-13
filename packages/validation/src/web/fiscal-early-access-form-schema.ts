import { z } from 'zod'

import { fiscalMonthlySalesRangeSchema } from '../billing/fiscal-monthly-sales-range-schema.ts'
import { fiscalNfceIssuanceSchema } from '../billing/fiscal-nfce-issuance-schema.ts'
import { requestFiscalEarlyAccessSchema } from '../billing/request-fiscal-early-access-schema.ts'

export const fiscalEarlyAccessFormSchema = requestFiscalEarlyAccessSchema.extend({
  nfceIssuance: z.string().pipe(fiscalNfceIssuanceSchema),
  monthlySalesRange: z.string().pipe(fiscalMonthlySalesRangeSchema),
})
