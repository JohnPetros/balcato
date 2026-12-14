import { BrazilianState } from '@balcato/core/billing/domain/structures'
import { z } from 'zod'

export const brazilianStateSchema = z.enum(BrazilianState, {
  error: 'Selecione um estado válido.',
})
