import { z } from 'zod'

export const fiscalEarlyAccessRequestResponseSchema = z.object({
  id: z.uuid(),
  requestedAt: z.iso.datetime(),
  requestedByName: z.string().min(1),
})
