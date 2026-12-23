import type { ProductStockControl } from '#mrp/domain/structures/product-stock-control.ts'
import type { ProductUnit } from '#mrp/domain/structures/product-unit.ts'
import type { SaleItemKind } from '#pdv/domain/structures/sale-item-kind.ts'
import type { SalesCatalogBrand } from '#pdv/domain/structures/sales-catalog-brand.ts'
import type { SalesCatalogSalePackaging } from '#pdv/domain/structures/sales-catalog-sale-packaging.ts'
import type { SalesCatalogSize } from '#pdv/domain/structures/sales-catalog-size.ts'

export type SalesCatalogProduct = {
  readonly productId: string
  readonly name: string
  readonly unit?: ProductUnit
  readonly kind: SaleItemKind
  readonly stockControl: ProductStockControl
  readonly isActive: boolean
  readonly isAvailable: boolean
  readonly availableQuantity?: number
  readonly sizes: readonly SalesCatalogSize[]
  /** Single stock Resale list in sale order; By-brand lists belong to each brand. */
  readonly salePackagings: readonly SalesCatalogSalePackaging[]
  readonly resaleBrands: readonly SalesCatalogBrand[]
}
