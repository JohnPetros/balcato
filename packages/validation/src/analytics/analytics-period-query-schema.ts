import { z } from 'zod'

import { analyticsPeriodSchema } from './analytics-period-schema.ts'

export const analyticsPeriodQuerySchema = z.strictObject({
  period: analyticsPeriodSchema.default('last-30-days'),
})

export type AnalyticsPeriodQuery = z.infer<typeof analyticsPeriodQuerySchema>
