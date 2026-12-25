import type { Brand } from '#mrp/domain/entities/brand.ts'
import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'

export type SalePackagingPricing = {
  brand?: Brand
  isPrimaryBrand: boolean
  salePackagings: readonly SalePackaging[]
}
