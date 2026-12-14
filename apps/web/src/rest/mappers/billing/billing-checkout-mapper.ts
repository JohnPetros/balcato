import { AppError } from '@balcato/core/shared/domain/errors'
import { billingCheckoutResponseSchema } from '@balcato/validation'

export const billingCheckoutMapper = (value: unknown): { checkoutUrl: string } => {
  const result = billingCheckoutResponseSchema.safeParse(value)
  if (!result.success) throw new AppError('A resposta do pagamento é inválida.')

  return result.data
}
