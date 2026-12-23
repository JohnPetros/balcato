import type { AccompanimentSnapshot } from '#pdv/domain/structures/accompaniment-snapshot.ts'
import type { BrandSnapshot } from '#pdv/domain/structures/brand-snapshot.ts'
import type { ProductSizeSnapshot } from '#pdv/domain/structures/product-size-snapshot.ts'
import type { ProductSnapshot } from '#pdv/domain/structures/product-snapshot.ts'
import type { SalePackagingSnapshot } from '#pdv/domain/structures/sale-packaging-snapshot.ts'
import type { StockConsumption } from '#pdv/domain/structures/stock-consumption.ts'
import type { OrderCostComponentSnapshot } from '#pdv/domain/structures/order-cost-component-snapshot.ts'

export type OrderLine = {
  readonly product: ProductSnapshot
  readonly brand?: BrandSnapshot
  readonly size?: ProductSizeSnapshot
  /** Absent on Portion lines and on Resale lines sold before sale packagings. */
  readonly salePackaging?: SalePackagingSnapshot
  readonly accompaniments: readonly AccompanimentSnapshot[]
  readonly quantity: number
  readonly baseUnitPrice: number
  readonly finalUnitPrice: number
  readonly subtotal: number
  readonly allocatedNetSalesCents: number
  readonly costComponents: readonly OrderCostComponentSnapshot[]
  readonly cogsCents: number | null
  readonly consumptions: readonly StockConsumption[]
}
