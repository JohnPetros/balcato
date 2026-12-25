import { describe, expect, it } from 'vitest'
import { mock } from 'vitest-mock-extended'

import { ProductCategory } from '#mrp/domain/structures/product-category.ts'
import type { StockAttentionSourceFact } from '#mrp/domain/structures/stock-attention-source-fact.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import { ListStockAttentionUseCase } from '#mrp/use-cases/list-stock-attention-use-case.ts'

describe('ListStockAttentionUseCase', () => {
  it('classifies, orders and caps the current tenant facts', async () => {
    const database = mock<MrpDatabase>()
    const repository = mock<MrpDatabaseRepositories['stockAttentionFactsRepository']>()
    if (!repository) throw new Error('test repository unavailable')
    database.readSnapshot.mockImplementation(async (operation) =>
      operation({ stockAttentionFactsRepository: repository }),
    )
    repository.listBatch.mockResolvedValue({
      items: [
        {
          establishmentId: 'shop-1',
          productId: 'limited',
          productName: 'Bolo',
          categories: [ProductCategory.Manufacturable],
          availableQuantity: 2,
          idealQuantity: 10,
          recipe: {
            yieldQuantity: 1,
            ingredients: [{ requiredQuantity: 1, availableQuantity: 0 }],
          },
        },
        {
          establishmentId: 'shop-1',
          productId: 'zero',
          productName: 'Leite',
          categories: [ProductCategory.Ingredient],
          availableQuantity: 0,
          idealQuantity: 2,
          recipe: null,
        },
        {
          establishmentId: 'shop-1',
          productId: 'normal',
          productName: 'Baunilha',
          categories: [ProductCategory.Ingredient],
          availableQuantity: 4,
          idealQuantity: 2,
          recipe: null,
        },
      ],
      nextCursor: undefined,
    })

    await expect(
      new ListStockAttentionUseCase(database).execute({ establishmentId: 'shop-1' }),
    ).resolves.toEqual([
      expect.objectContaining({ productId: 'zero', kind: 'zero-stock' }),
      expect.objectContaining({ productId: 'limited', kind: 'below-ideal' }),
    ])
  })

  it('ranks limited production by lowest capacity before capping the list', async () => {
    const facts = await listAttention([
      fakeLimitedProduct('product-a', 15),
      fakeLimitedProduct('product-b', 12),
      fakeLimitedProduct('product-c', 10),
      fakeLimitedProduct('product-d', 8),
      fakeLimitedProduct('product-e', 0.5),
      fakeLimitedProduct('product-f', 0),
    ])

    expect(
      facts.map(({ productId, kind, maximumProducibleQuantity }) => ({
        productId,
        kind,
        maximumProducibleQuantity,
      })),
    ).toEqual([
      {
        productId: 'product-f',
        kind: 'limited-production',
        maximumProducibleQuantity: 0,
      },
      {
        productId: 'product-e',
        kind: 'limited-production',
        maximumProducibleQuantity: 0.5,
      },
      {
        productId: 'product-d',
        kind: 'limited-production',
        maximumProducibleQuantity: 8,
      },
      {
        productId: 'product-c',
        kind: 'limited-production',
        maximumProducibleQuantity: 10,
      },
      {
        productId: 'product-b',
        kind: 'limited-production',
        maximumProducibleQuantity: 12,
      },
    ])
  })

  it('falls back to product ID when no limited product can be produced', async () => {
    const facts = await listAttention([
      fakeLimitedProduct('product-b', -4),
      fakeLimitedProduct('product-a', 0),
    ])

    expect(facts.map(({ productId }) => productId)).toEqual(['product-a', 'product-b'])
    expect(
      facts.map(({ maximumProducibleQuantity }) => maximumProducibleQuantity),
    ).toEqual([0, 0])
  })

  it('keeps zero-stock and below-ideal products ahead of limited production', async () => {
    const facts = await listAttention([
      fakeLimitedProduct('limited', 0),
      { ...fakeLimitedProduct('below-small-gap', 50), availableQuantity: 19 },
      { ...fakeLimitedProduct('below-large-gap', 50), availableQuantity: 5 },
      { ...fakeLimitedProduct('zero', 50), availableQuantity: 0 },
    ])

    expect(facts.map(({ productId }) => productId)).toEqual([
      'zero',
      'below-large-gap',
      'below-small-gap',
      'limited',
    ])
  })

  it('derives capacity from the scarcest ingredient and the recipe yield', async () => {
    const facts = await listAttention([
      {
        ...fakeLimitedProduct('product-a', 0),
        recipe: {
          yieldQuantity: 4,
          ingredients: [
            { requiredQuantity: 2, availableQuantity: 100 },
            { requiredQuantity: 2, availableQuantity: 6 },
          ],
        },
      },
    ])

    expect(facts).toEqual([
      expect.objectContaining({
        productId: 'product-a',
        kind: 'limited-production',
        availableQuantity: 25,
        maximumProducibleQuantity: 12,
        destination: 'recipe',
      }),
    ])
  })

  it('reports limited production only when capacity cannot meet the target', async () => {
    const facts = await listAttention([
      fakeLimitedProduct('meets-ideal', 20),
      { ...fakeLimitedProduct('without-ideal', 3), idealQuantity: null },
      { ...fakeLimitedProduct('without-ideal-or-capacity', 0), idealQuantity: null },
      {
        ...fakeLimitedProduct('not-manufacturable', 0),
        categories: [ProductCategory.Resale],
      },
    ])

    expect(facts.map(({ productId }) => productId)).toEqual(['without-ideal-or-capacity'])
  })

  it('does not report stock that matches the ideal quantity', async () => {
    const facts = await listAttention([
      { ...fakeLimitedProduct('product-a', 50), availableQuantity: 20 },
    ])

    expect(facts).toEqual([])
  })
})

function fakeLimitedProduct(
  productId: string,
  capacity: number,
): StockAttentionSourceFact {
  return {
    establishmentId: 'shop-1',
    productId,
    productName: productId,
    categories: [ProductCategory.Manufacturable],
    availableQuantity: 25,
    idealQuantity: 20,
    recipe: {
      yieldQuantity: 1,
      ingredients: [{ requiredQuantity: 1, availableQuantity: capacity }],
    },
  }
}

function listAttention(items: readonly StockAttentionSourceFact[]) {
  const database = mock<MrpDatabase>()
  const repository =
    mock<NonNullable<MrpDatabaseRepositories['stockAttentionFactsRepository']>>()
  database.readSnapshot.mockImplementation(async (operation) =>
    operation({ stockAttentionFactsRepository: repository }),
  )
  repository.listBatch.mockResolvedValue({ items, nextCursor: undefined })

  return new ListStockAttentionUseCase(database).execute({ establishmentId: 'shop-1' })
}
