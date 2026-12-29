import type { AnalyticsPeriod } from '#analytics/domain/structures/analytics-period.ts'
import type { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { OrderPaymentMethod } from '#pdv/domain/structures/order-payment-method.ts'
import type { ProductTelemetryBlockReason } from '#shared/interfaces/product-telemetry-block-reason.ts'
import type { ProductTelemetryDashboardDrillDown } from '#shared/interfaces/product-telemetry-dashboard-drill-down.ts'
import type { ProductTelemetryEnvironment } from '#shared/interfaces/product-telemetry-environment.ts'
import type { ProductTelemetryEventName } from '#shared/interfaces/product-telemetry-event-name.ts'
import type { ProductTelemetryFailureCode } from '#shared/interfaces/product-telemetry-failure-code.ts'
import type { ProductTelemetryFieldName } from '#shared/interfaces/product-telemetry-field-name.ts'
import type { ProductTelemetryFeature } from '#shared/interfaces/product-telemetry-feature.ts'
import type { ProductTelemetryStatusClass } from '#shared/interfaces/product-telemetry-status-class.ts'
import type { ProductTelemetryStockOutcome } from '#shared/interfaces/product-telemetry-stock-outcome.ts'
import type { ProductTelemetryWorkflow } from '#shared/interfaces/product-telemetry-workflow.ts'

type EventBase<TEvent extends ProductTelemetryEventName> = {
  event: TEvent
  schema_version: 1
  environment: ProductTelemetryEnvironment
}

type IdentityContext = {
  establishment_id: string
  role: UserProfile
}

type OptionalIdentityContext =
  | IdentityContext
  | {
      establishment_id?: never
      role?: never
    }

type OperationalWorkflow = Exclude<ProductTelemetryWorkflow, 'onboarding'>
type PdvWorkflow = 'sale' | 'order_cancellation'
type NonProductionOperationalWorkflow = Exclude<
  OperationalWorkflow,
  'production' | PdvWorkflow
>
type TelemetryFields<TWorkflow extends ProductTelemetryWorkflow> = readonly [
  ProductTelemetryFieldName<TWorkflow>,
  ...ProductTelemetryFieldName<TWorkflow>[],
]
type SubmittedFailureCode = Exclude<ProductTelemetryFailureCode, 'insufficient_stock'>
type StockWriteOffFailureCode = ProductTelemetryFailureCode
type PreviewFailureCode = Exclude<ProductTelemetryFailureCode, 'insufficient_stock'>
type AccountActivationFailureCode =
  | 'unauthorized'
  | 'forbidden'
  | 'network_error'
  | 'server_error'
  | 'unknown'

export type ProductTelemetryEvent =
  | (EventBase<'feature_visited'> & {
      feature: ProductTelemetryFeature
    } & IdentityContext)
  | (EventBase<
      | 'dashboard_period_changed'
      | 'dashboard_refreshed'
      | 'dashboard_cost_coverage_opened'
      | 'dashboard_cost_coverage_missing'
    > & {
      period: AnalyticsPeriod
    } & IdentityContext)
  | (EventBase<'dashboard_drill_down_selected'> &
      ProductTelemetryDashboardDrillDown &
      IdentityContext)
  | (EventBase<'dashboard_source_unavailable' | 'dashboard_stale_data_presented'> & {
      source: 'sales' | 'stock'
    } & IdentityContext)
  | (EventBase<'onboarding_started'> & {
      workflow: 'onboarding'
      workflow_id: string
    } & OptionalIdentityContext)
  | (EventBase<'onboarding_registration_completed'> & {
      workflow: 'onboarding'
      workflow_id: string
      attempt: number
      duration_ms?: number
    } & OptionalIdentityContext)
  | (EventBase<'email_confirmation_completed'> & {
      workflow: 'onboarding'
    } & OptionalIdentityContext &
      (
        | { workflow_id: string; duration_ms?: number }
        | { workflow_id?: never; duration_ms?: never }
      ))
  | (EventBase<'workflow_started'> & {
      workflow: OperationalWorkflow
      workflow_id: string
    } & IdentityContext)
  | (EventBase<'workflow_completed'> & {
      workflow: Exclude<OperationalWorkflow, PdvWorkflow>
      workflow_id: string
      attempt: number
      duration_ms?: number
    } & IdentityContext)
  | (EventBase<'workflow_completed'> & {
      workflow: 'sale'
      workflow_id: string
      attempt: number
      payment_method: OrderPaymentMethod
      item_count: number
      channel_used: boolean
      combo_applied: boolean
      duration_ms?: number
    } & IdentityContext)
  | (EventBase<'workflow_completed'> & {
      workflow: 'order_cancellation'
      workflow_id: string
      attempt: number
      stock_outcome: ProductTelemetryStockOutcome
      duration_ms?: number
    } & IdentityContext)
  | (EventBase<'workflow_validation_failed'> & {
      workflow: 'onboarding'
      workflow_id: string
      attempt: number
      fields: TelemetryFields<'onboarding'>
    } & OptionalIdentityContext)
  | (EventBase<'workflow_validation_failed'> & {
      workflow: NonProductionOperationalWorkflow
      workflow_id: string
      attempt: number
      fields: TelemetryFields<NonProductionOperationalWorkflow>
    } & IdentityContext)
  | (EventBase<'workflow_validation_failed'> & {
      workflow: 'order_cancellation'
      workflow_id: string
      attempt: number
      fields: TelemetryFields<'order_cancellation'>
    } & IdentityContext)
  | (EventBase<'workflow_blocked'> & {
      workflow: 'sale'
      workflow_id: string
      attempt: number
      phase: 'submission'
      block_reasons: readonly [
        ProductTelemetryBlockReason,
        ...ProductTelemetryBlockReason[],
      ]
    } & IdentityContext)
  | (EventBase<'workflow_blocked'> & {
      workflow: 'onboarding'
      workflow_id: string
      fields: TelemetryFields<'onboarding'>
      phase: 'validation'
      failure_code: 'invalid_input'
    } & OptionalIdentityContext)
  | (EventBase<'workflow_blocked'> & {
      workflow: 'stock_write_off'
      workflow_id: string
      fields: TelemetryFields<'stock_write_off'>
      phase: 'validation'
      failure_code: 'invalid_input' | 'insufficient_stock'
    } & IdentityContext)
  | (EventBase<'workflow_blocked'> & {
      workflow: 'product_creation' | 'stock_entry'
      workflow_id: string
      fields: TelemetryFields<'product_creation' | 'stock_entry'>
      phase: 'validation'
      failure_code: 'invalid_input'
    } & IdentityContext)
  | (EventBase<'workflow_blocked'> & {
      workflow: 'production'
      workflow_id: string
      fields: TelemetryFields<'production'>
      phase: 'validation'
      failure_code: 'invalid_input'
    } & IdentityContext)
  | (EventBase<'workflow_blocked'> & {
      workflow: 'production'
      workflow_id: string
      fields: TelemetryFields<'production'>
      phase: 'preview'
      failure_code: 'insufficient_stock' | 'dependency_unavailable' | 'unknown'
    } & IdentityContext)
  | (EventBase<'workflow_failed'> & {
      workflow: 'onboarding'
      workflow_id: string
      attempt: number
      phase: 'submission'
      failure_code: SubmittedFailureCode
      status_class?: ProductTelemetryStatusClass
    } & OptionalIdentityContext)
  | (EventBase<'workflow_failed'> & {
      workflow: 'stock_write_off' | 'production'
      workflow_id: string
      attempt: number
      phase: 'submission'
      failure_code: StockWriteOffFailureCode
      status_class?: ProductTelemetryStatusClass
    } & IdentityContext)
  | (EventBase<'workflow_failed'> & {
      workflow: 'product_creation' | 'stock_entry' | PdvWorkflow
      workflow_id: string
      attempt: number
      phase: 'submission'
      failure_code: SubmittedFailureCode
      status_class?: ProductTelemetryStatusClass
    } & IdentityContext)
  | (EventBase<'workflow_failed'> & {
      workflow: 'onboarding'
      phase: 'submission'
      failure_code: SubmittedFailureCode
      workflow_id?: string
      status_class?: ProductTelemetryStatusClass
    } & OptionalIdentityContext)
  | (EventBase<'workflow_failed'> & {
      workflow: 'onboarding'
      phase: 'account_activation'
      failure_code: AccountActivationFailureCode
      workflow_id?: string
      status_class?: ProductTelemetryStatusClass
    } & OptionalIdentityContext)
  | (EventBase<'workflow_failed'> & {
      workflow: 'production'
      workflow_id: string
      phase: 'preview'
      failure_code: PreviewFailureCode
      status_class?: ProductTelemetryStatusClass
    } & IdentityContext)
