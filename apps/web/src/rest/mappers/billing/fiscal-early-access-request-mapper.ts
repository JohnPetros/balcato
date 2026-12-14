import type { FiscalEarlyAccessRequestSummary } from '@balcato/core/billing/domain/structures'
import { AppError } from '@balcato/core/shared/domain/errors'
import { fiscalEarlyAccessRequestResponseSchema } from '@balcato/validation'

export const fiscalEarlyAccessRequestMapper = (
  value: unknown,
): FiscalEarlyAccessRequestSummary => {
  const result = fiscalEarlyAccessRequestResponseSchema.safeParse(value)
  if (!result.success) {
    throw new AppError('A resposta da solicitação de acesso antecipado é inválida.')
  }

  return { ...result.data, requestedAt: new Date(result.data.requestedAt) }
}
