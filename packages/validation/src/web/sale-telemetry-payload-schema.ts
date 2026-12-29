import { orderPaymentMethodSchema } from '../pdv/order-payment-method-schema.ts'
import { productTelemetryContextSchema } from './product-telemetry-context-schema.ts'
import { createProductTelemetryEventSchema } from './product-telemetry-event-schema-helpers.ts'
import { productTelemetryFailureCodeSchema } from './product-telemetry-failure-code-schema.ts'
import { productTelemetryStatusClassSchema } from './product-telemetry-status-class-schema.ts'
import { z } from 'zod'

const saleBlockReasonsSchema = z
  .array(
    z.enum([
      'prices_changed',
      'combos_changed',
      'insufficient_stock',
      'invalid_configuration',
      'order_outdated',
    ]),
  )
  .min(1)
  .refine((reasons) => new Set(reasons).size === reasons.length)

const saleFailureCodeSchema = productTelemetryFailureCodeSchema.exclude([
  'insufficient_stock',
])

const saleContext = productTelemetryContextSchema.shape

export const saleTelemetryPayloadSchema = z.union([
  createProductTelemetryEventSchema({
    event: z.literal('workflow_started'),
    workflow: z.literal('sale'),
    workflow_id: z.string().min(1),
    ...saleContext,
  }),
  createProductTelemetryEventSchema({
    event: z.literal('workflow_completed'),
    workflow: z.literal('sale'),
    workflow_id: z.string().min(1),
    attempt: z.number().int().positive(),
    payment_method: orderPaymentMethodSchema,
    item_count: z.number().int().positive(),
    channel_used: z.boolean(),
    combo_applied: z.boolean(),
    duration_ms: z.number().finite().nonnegative().optional(),
    ...saleContext,
  }),
  createProductTelemetryEventSchema({
    event: z.literal('workflow_blocked'),
    workflow: z.literal('sale'),
    workflow_id: z.string().min(1),
    attempt: z.number().int().positive(),
    phase: z.literal('submission'),
    block_reasons: saleBlockReasonsSchema,
    ...saleContext,
  }),
  createProductTelemetryEventSchema({
    event: z.literal('workflow_failed'),
    workflow: z.literal('sale'),
    workflow_id: z.string().min(1),
    attempt: z.number().int().positive(),
    phase: z.literal('submission'),
    failure_code: saleFailureCodeSchema,
    status_class: productTelemetryStatusClassSchema.optional(),
    ...saleContext,
  }),
])
