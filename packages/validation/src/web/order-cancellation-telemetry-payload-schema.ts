import { productTelemetryContextSchema } from './product-telemetry-context-schema.ts'
import { createProductTelemetryEventSchema } from './product-telemetry-event-schema-helpers.ts'
import { productTelemetryFailureCodeSchema } from './product-telemetry-failure-code-schema.ts'
import { productTelemetryStatusClassSchema } from './product-telemetry-status-class-schema.ts'
import { z } from 'zod'

const orderCancellationFieldsSchema = z
  .array(z.enum(['reason', 'lineDispositions']))
  .min(1)
  .refine((fields) => new Set(fields).size === fields.length)

const orderCancellationFailureCodeSchema = productTelemetryFailureCodeSchema.exclude([
  'insufficient_stock',
])

const orderCancellationContext = productTelemetryContextSchema.shape

export const orderCancellationTelemetryPayloadSchema = z.union([
  createProductTelemetryEventSchema({
    event: z.literal('workflow_started'),
    workflow: z.literal('order_cancellation'),
    workflow_id: z.string().min(1),
    ...orderCancellationContext,
  }),
  createProductTelemetryEventSchema({
    event: z.literal('workflow_completed'),
    workflow: z.literal('order_cancellation'),
    workflow_id: z.string().min(1),
    attempt: z.number().int().positive(),
    stock_outcome: z.enum(['all_returned', 'all_loss', 'mixed']),
    duration_ms: z.number().finite().nonnegative().optional(),
    ...orderCancellationContext,
  }),
  createProductTelemetryEventSchema({
    event: z.literal('workflow_validation_failed'),
    workflow: z.literal('order_cancellation'),
    workflow_id: z.string().min(1),
    attempt: z.number().int().positive(),
    fields: orderCancellationFieldsSchema,
    ...orderCancellationContext,
  }),
  createProductTelemetryEventSchema({
    event: z.literal('workflow_failed'),
    workflow: z.literal('order_cancellation'),
    workflow_id: z.string().min(1),
    attempt: z.number().int().positive(),
    phase: z.literal('submission'),
    failure_code: orderCancellationFailureCodeSchema,
    status_class: productTelemetryStatusClassSchema.optional(),
    ...orderCancellationContext,
  }),
])
