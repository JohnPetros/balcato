export const BillingPlanCode = {
  Complete: 'balcato-complete',
} as const

export type BillingPlanCode = (typeof BillingPlanCode)[keyof typeof BillingPlanCode]

export type BillingPlan = {
  readonly code: BillingPlanCode
  readonly name: 'Balcato Completo'
  readonly monthlyPrice: 99.9
  readonly currency: 'BRL'
  readonly interval: 'monthly'
}

export const BalcatoCompletePlan: BillingPlan = {
  code: BillingPlanCode.Complete,
  name: 'Balcato Completo',
  monthlyPrice: 99.9,
  currency: 'BRL',
  interval: 'monthly',
}
