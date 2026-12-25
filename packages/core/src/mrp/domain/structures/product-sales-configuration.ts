import type { ProductCategory } from '#mrp/domain/structures/product-category.ts'
import type { ProductStatus } from '#mrp/domain/structures/product-status.ts'
import type { ProductStockControl } from '#mrp/domain/structures/product-stock-control.ts'

export type ProductSalesConfiguration = {
  readonly establishmentId: string
  readonly productId: string
  readonly name: string
  readonly categories: readonly ProductCategory[]
  readonly status: ProductStatus
  readonly stockControl: ProductStockControl
  readonly sizes: readonly {
    sizeId: string
    name: string
    price: number
    isActive: boolean
    accompaniments: readonly {
      accompanimentId: string
      productId: string
      name: string
      type: string
      basePrice: number
      isActive: boolean
    }[]
  }[]
  /** Absent only in events serialized before sale packagings existed. */
  readonly salePackagings?: readonly {
    salePackagingId: string
    brandId?: string
    brandName?: string
    name: string
    quantity: number
    price: number
    isActive: boolean
  }[]
  /** @deprecated Pre-release event payload only. No producer sets it. */
  readonly resaleConfigurations?: readonly {
    brandId?: string
    brandName?: string
    price: number
    isActive: boolean
  }[]
  readonly updatedAt: Date
}
