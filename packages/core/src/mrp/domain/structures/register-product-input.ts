import type { ProductCategory } from '#mrp/domain/structures/product-category.ts'
import type { RegisterProductSizeInput } from '#mrp/domain/structures/register-product-size-input.ts'
import type { ProductRegistrationBrandInput } from '#mrp/domain/structures/product-registration-brand-input.ts'
import type { ProductStockControl } from '#mrp/domain/structures/product-stock-control.ts'
import type { ProductUnit } from '#mrp/domain/structures/product-unit.ts'
import type { SalePackagingInput } from '#mrp/domain/structures/sale-packaging-input.ts'

export type RegisterProductInput = {
  readonly name: string
  readonly unit: ProductUnit
  readonly categories: readonly ProductCategory[]
  readonly stockControl: ProductStockControl
  readonly allowNegativeStock?: boolean
  readonly idealStock: number
  readonly currentUnitCost?: number
  readonly initialStock?: number
  readonly brands?: readonly ProductRegistrationBrandInput[]
  readonly salePackagings?: readonly SalePackagingInput[]
  readonly accompanimentPrice?: number
  readonly sizes?: readonly RegisterProductSizeInput[]
}
