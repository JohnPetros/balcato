import type { StockAttentionSourceFact } from '@balcato/core/mrp/domain/structures'
import type { ProductCategory } from '@balcato/core/mrp/domain/structures'

export class DrizzleStockAttentionSourceFactMapper {
  static toDomain(input: {
    establishmentId: string
    productId: string
    productName: string
    categories: readonly ProductCategory[]
    availableQuantity: number
    idealQuantity: number | null
    recipe?: StockAttentionSourceFact['recipe']
  }): StockAttentionSourceFact {
    return { ...input, recipe: input.recipe ?? null }
  }
}
