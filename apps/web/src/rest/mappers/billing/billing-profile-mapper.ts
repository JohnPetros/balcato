import type { BillingProfile } from '@balcato/core/billing/domain/entities'
import { AppError } from '@balcato/core/shared/domain/errors'
import { billingProfileResponseSchema } from '@balcato/validation'

export const billingProfileMapper = (value: unknown): BillingProfile => {
  const result = billingProfileResponseSchema.safeParse(value)
  if (!result.success)
    throw new AppError('A resposta dos dados de faturamento é inválida.')

  const { createdAt, updatedAt, ...profile } = result.data

  return {
    ...profile,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
  }
}
