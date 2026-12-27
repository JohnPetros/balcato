import { analyticsPeriodSchema } from '../analytics/analytics-period-schema.ts'
import { productTelemetryContextSchema } from './product-telemetry-context-schema.ts'
import { createProductTelemetryEventSchema } from './product-telemetry-event-schema-helpers.ts'
import { z } from 'zod'

const dashboardContext = productTelemetryContextSchema.shape
const sourceSchema = z.enum(['sales', 'stock'])

function createPeriodSchema<TEvent extends string>(event: TEvent) {
  return createProductTelemetryEventSchema({
    event: z.literal(event),
    period: analyticsPeriodSchema,
    ...dashboardContext,
  })
}

function createSourceSchema<TEvent extends string>(event: TEvent) {
  return createProductTelemetryEventSchema({
    event: z.literal(event),
    source: sourceSchema,
    ...dashboardContext,
  })
}

function createDrillDownSchema<TSection extends string, TDestination extends string>(
  section: TSection,
  destination: TDestination,
) {
  return createProductTelemetryEventSchema({
    event: z.literal('dashboard_drill_down_selected'),
    section: z.literal(section),
    destination: z.literal(destination),
    ...dashboardContext,
  })
}

export const dashboardTelemetryPayloadSchema = z.union([
  createPeriodSchema('dashboard_period_changed'),
  createPeriodSchema('dashboard_refreshed'),
  createPeriodSchema('dashboard_cost_coverage_opened'),
  createPeriodSchema('dashboard_cost_coverage_missing'),
  createDrillDownSchema('product_ranking', 'product_details'),
  createDrillDownSchema('cost_coverage', 'product_details'),
  createDrillDownSchema('stock_attention', 'product_stock'),
  createDrillDownSchema('stock_attention', 'product_recipe'),
  createDrillDownSchema('sales_channels', 'sales_channels'),
  createSourceSchema('dashboard_source_unavailable'),
  createSourceSchema('dashboard_stale_data_presented'),
])
