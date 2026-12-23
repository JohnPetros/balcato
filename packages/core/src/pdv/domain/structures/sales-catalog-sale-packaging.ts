export type SalesCatalogSalePackaging = {
  readonly salePackagingId: string
  readonly name: string
  /** Stock units consumed per unit sold. */
  readonly quantity: number
  readonly basePrice: number
  readonly isActive: boolean
  /** Active and the balance covers at least one unit of the packaging. */
  readonly isAvailable: boolean
}
