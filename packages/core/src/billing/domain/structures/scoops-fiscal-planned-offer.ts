// Planned offer, not sellable: it stays outside `BillingPlanCode`.
export const ScoopsFiscalPlannedOffer = {
  name: 'Scoops Fiscal',
  plannedMonthlyPrice: 199.9,
  currency: 'BRL',
  interval: 'monthly',
  invoicesPerCycle: 1000,
  extraInvoicePrice: 0.1,
} as const
