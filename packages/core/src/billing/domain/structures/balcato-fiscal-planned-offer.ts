// Planned offer, not sellable: it stays outside `BillingPlanCode`.
export const BalcatoFiscalPlannedOffer = {
  name: 'Balcato Fiscal',
  plannedMonthlyPrice: 199.9,
  currency: 'BRL',
  interval: 'monthly',
  invoicesPerCycle: 1000,
  extraInvoicePrice: 0.1,
} as const
