import { FiscalNfceIssuance } from '@balcato/core/billing/domain/structures'
import { z } from 'zod'

export const fiscalNfceIssuanceSchema = z.enum(FiscalNfceIssuance, {
  error: 'Escolha uma resposta para enviar.',
})
