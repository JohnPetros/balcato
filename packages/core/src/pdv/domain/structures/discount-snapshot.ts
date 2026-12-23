import type { DiscountComponent } from '#pdv/domain/structures/discount-component.ts'
import type { DiscountType } from '#pdv/domain/structures/discount-type.ts'

export type DiscountSnapshot = {
  readonly discountId: string
  readonly name: string
  readonly type: DiscountType
  readonly fixedPrice: number
  /** Resale components carry `salePackagingId`, except in older orders. */
  readonly components: readonly DiscountComponent[]
}
