import type { FiscalEarlyAccessRequestSummary } from '@scoops/core/billing/domain/structures'
import { AppError } from '@scoops/core/shared/domain/errors'
import { fiscalEarlyAccessRequestResponseSchema } from '@scoops/validation'

export const fiscalEarlyAccessRequestMapper = (
  value: unknown,
): FiscalEarlyAccessRequestSummary => {
  const result = fiscalEarlyAccessRequestResponseSchema.safeParse(value)
  if (!result.success) {
    throw new AppError('A resposta da solicitação de acesso antecipado é inválida.')
  }

  return { ...result.data, requestedAt: new Date(result.data.requestedAt) }
}
