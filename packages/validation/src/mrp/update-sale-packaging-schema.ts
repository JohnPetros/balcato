import { z } from 'zod'

import { registerSalePackagingSchema } from './register-sale-packaging-schema.ts'

export const updateSalePackagingSchema = registerSalePackagingSchema
  .partial()
  .extend({ isActive: z.boolean().optional() })
  .refine((input) => Object.keys(input).length > 0, {
    message: 'Informe ao menos um campo da embalagem.',
  })
