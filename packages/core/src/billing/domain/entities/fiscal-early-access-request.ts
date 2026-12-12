import type { BillingAccessStatus } from '#billing/domain/structures/billing-access-status.ts'
import type { FiscalMonthlySalesRange } from '#billing/domain/structures/fiscal-monthly-sales-range.ts'
import type { FiscalNfceIssuance } from '#billing/domain/structures/fiscal-nfce-issuance.ts'
import type { Entity } from '#shared/domain/entities/entity.ts'

export type FiscalEarlyAccessRequest = Entity & {
  establishmentId: string
  requestedByUserId: string
  requestedByName: string
  nfceIssuance: FiscalNfceIssuance
  monthlySalesRange: FiscalMonthlySalesRange
  whatsapp?: string
  comment?: string
  accessStatus: BillingAccessStatus
  requestedAt: Date
  createdAt: Date
  updatedAt: Date
}
