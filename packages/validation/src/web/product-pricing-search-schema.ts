import { z } from 'zod'

export const productPricingSearchSchema = z.object({
  // Links saved before sale packagings still carry `resale`.
  focus: z
    .enum(['sizes', 'sale-packagings', 'resale'])
    .transform((focus) => (focus === 'resale' ? 'sale-packagings' : focus))
    .optional()
    .catch(undefined),
})
