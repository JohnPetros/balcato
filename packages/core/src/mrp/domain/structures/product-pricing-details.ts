import type { Product } from '#mrp/domain/entities/product.ts'
import type { ProductSizePricing } from '#mrp/domain/structures/product-size-pricing.ts'
import type { SalePackagingPricing } from '#mrp/domain/structures/sale-packaging-pricing.ts'

export type ProductPricingDetails = {
  product: Product
  mode: 'portion' | 'resale-single' | 'resale-by-brand' | 'accompaniment'
  sizes: readonly ProductSizePricing[]
  salePackagingLists: readonly SalePackagingPricing[]
  accompanimentPrice: number | null
  suggestedAccompanimentPrice: number | null
}
