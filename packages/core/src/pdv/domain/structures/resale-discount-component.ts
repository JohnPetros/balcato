export type ResaleDiscountComponent = {
  readonly kind: 'resale'
  readonly productId: string
  readonly quantity: number
  readonly brandId?: string
  /** Absent only on migrated components that had no matching configuration. */
  readonly salePackagingId?: string
}
