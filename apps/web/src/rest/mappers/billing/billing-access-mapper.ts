import type { BillingAccess } from '@balcato/core/billing/domain/structures'
import { AppError } from '@balcato/core/shared/domain/errors'
import { billingAccessResponseSchema } from '@balcato/validation'

export const billingAccessMapper = (value: unknown): BillingAccess => {
  const result = billingAccessResponseSchema.safeParse(value)
  if (!result.success) throw new AppError('A resposta de acesso é inválida.')

  return result.data
}
