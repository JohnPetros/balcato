import { FiscalMonthlySalesRange } from '@balcato/core/billing/domain/structures'
import { z } from 'zod'

export const fiscalMonthlySalesRangeSchema = z.enum(FiscalMonthlySalesRange, {
  error: 'Escolha uma faixa para enviar.',
})
