import { faker } from '@faker-js/faker'

import { ProductCategory } from '#mrp/domain/structures/product-category.ts'
import type { StockAttentionSourceFact } from '#mrp/domain/structures/stock-attention-source-fact.ts'

export class StockAttentionSourceFactFaker {
  static fake(
    overrides: Partial<StockAttentionSourceFact> = {},
  ): StockAttentionSourceFact {
    const idealQuantity = faker.number.int({ min: 1, max: 50 })

    return {
      establishmentId: faker.string.uuid(),
      productId: faker.string.uuid(),
      productName: faker.commerce.productName(),
      categories: [ProductCategory.Manufacturable],
      availableQuantity: idealQuantity + faker.number.int({ min: 0, max: 50 }),
      idealQuantity,
      recipe: {
        yieldQuantity: 1,
        ingredients: [
          {
            requiredQuantity: 1,
            availableQuantity: idealQuantity + faker.number.int({ min: 0, max: 50 }),
          },
        ],
      },
      ...overrides,
    }
  }

  static fakeMany(count = 10): StockAttentionSourceFact[] {
    return Array.from({ length: count }, () => StockAttentionSourceFactFaker.fake())
  }
}
