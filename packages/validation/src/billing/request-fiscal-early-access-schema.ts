import { z } from 'zod'

import { fiscalMonthlySalesRangeSchema } from './fiscal-monthly-sales-range-schema.ts'
import { fiscalNfceIssuanceSchema } from './fiscal-nfce-issuance-schema.ts'
import { optionalBrazilianPhoneSchema } from './optional-brazilian-phone-schema.ts'

const COMMENT_LENGTH_MESSAGE = 'Use no máximo 500 caracteres.'

export const requestFiscalEarlyAccessSchema = z.object({
  nfceIssuance: fiscalNfceIssuanceSchema,
  monthlySalesRange: fiscalMonthlySalesRangeSchema,
  whatsapp: optionalBrazilianPhoneSchema,
  comment: z
    .string()
    .trim()
    .max(500, COMMENT_LENGTH_MESSAGE)
    .optional()
    .transform((value) => value || undefined),
})
