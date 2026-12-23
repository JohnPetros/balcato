import type { DiscountStatus } from '#pdv/domain/structures/discount-status.ts'

export type SalePackagingRemovalImpact = {
  salePackagingName: string
  combos: readonly {
    discountId: string
    name: string
    status: DiscountStatus
  }[]
}
