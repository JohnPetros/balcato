import type { SaleItemKind } from '#pdv/domain/structures/sale-item-kind.ts'

export type CartLineInput = {
  readonly productId: string
  readonly kind: SaleItemKind
  readonly quantity: number
  readonly sizeId?: string
  readonly brandId?: string
  /** Required for Resale lines; Portion lines never carry it. */
  readonly salePackagingId?: string
  readonly accompanimentIds: readonly string[]
}
