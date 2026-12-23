export type SalePackagingSnapshot = {
  readonly salePackagingId: string
  readonly name: string
  /** Stock units consumed per unit sold. */
  readonly quantity: number
}
