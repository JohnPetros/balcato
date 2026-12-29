import { z } from 'zod'

export const analyticsPeriodSchema = z.enum([
  'today',
  'last-7-days',
  'last-30-days',
  'last-90-days',
])
