import { z } from 'zod'

import { brazilianPhoneSchema } from './brazilian-phone-schema.ts'

export const optionalBrazilianPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined)
  .pipe(brazilianPhoneSchema.optional())
