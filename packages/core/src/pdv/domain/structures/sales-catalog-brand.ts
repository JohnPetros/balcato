import type { SalesCatalogSalePackaging } from '#pdv/domain/structures/sales-catalog-sale-packaging.ts'

export type SalesCatalogBrand = {
  readonly brandId: string
  readonly name: string
  readonly isActive: boolean
  readonly isAvailable: boolean
  readonly availableQuantity?: number
  readonly salePackagings: readonly SalesCatalogSalePackaging[]
}
