import { beforeEach, describe, expect, it } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'

import { ProductCategory } from '#mrp/domain/structures/product-category.ts'
import type { ProductSalesConfiguration } from '#mrp/domain/structures/product-sales-configuration.ts'
import { ProductStatus } from '#mrp/domain/structures/product-status.ts'
import { ProductStockControl } from '#mrp/domain/structures/product-stock-control.ts'
import { ComboFaker } from '#pdv/domain/entities/fakers/combo-faker.ts'
import type { Combo } from '#pdv/domain/entities/combo.ts'
import type { DiscountComponent } from '#pdv/domain/structures/discount-component.ts'
import { DiscountStatus } from '#pdv/domain/structures/discount-status.ts'
import type { DiscountsRepository } from '#pdv/interfaces/discounts-repository.ts'
import type { PdvDatabase } from '#pdv/interfaces/pdv-database.ts'
import { RevalidateCombosForProductUseCase } from '#pdv/use-cases/revalidate-combos-for-product-use-case.ts'

const pack = {
  salePackagingId: 'pack',
  name: 'Pack com 6',
  quantity: 6,
  price: 21,
  isActive: true,
}

const configuration: ProductSalesConfiguration = {
  establishmentId: 'e1',
  productId: 'p1',
  name: 'Água',
  categories: [ProductCategory.Resale],
  status: ProductStatus.Active,
  stockControl: ProductStockControl.Single,
  sizes: [],
  salePackagings: [pack],
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
}

const byBrand: ProductSalesConfiguration = {
  ...configuration,
  stockControl: ProductStockControl.ByBrand,
  salePackagings: [{ ...pack, brandId: 'kibon', brandName: 'Kibon' }],
}

/** A payload serialized before sale packagings existed. */
const legacy: ProductSalesConfiguration = {
  ...configuration,
  salePackagings: undefined,
  resaleConfigurations: [{ price: 4, isActive: false }],
}

const portion: ProductSalesConfiguration = {
  ...configuration,
  categories: [ProductCategory.Portion],
  salePackagings: [],
  sizes: [
    {
      sizeId: 'size-1',
      name: '300 g',
      price: 20,
      isActive: true,
      accompaniments: [
        {
          accompanimentId: 'granola',
          productId: 'granola-product',
          name: 'Granola',
          type: 'Extra',
          basePrice: 2,
          isActive: true,
        },
      ],
    },
  ],
}

const resaleComponent: DiscountComponent = {
  kind: 'resale',
  productId: 'p1',
  quantity: 1,
  salePackagingId: 'pack',
}

const portionComponent: DiscountComponent = {
  kind: 'portion',
  productId: 'p1',
  quantity: 1,
  sizeId: 'size-1',
  accompanimentIds: ['granola'],
}

function comboWith(component: DiscountComponent, overrides: Partial<Combo> = {}): Combo {
  return ComboFaker.fake({
    id: 'combo-1',
    establishmentId: 'e1',
    components: [component, { kind: 'resale', productId: 'other', quantity: 1 }],
    ...overrides,
  })
}

describe('RevalidateCombosForProductUseCase', () => {
  let database: MockProxy<PdvDatabase>
  let discounts: MockProxy<DiscountsRepository>
  let useCase: RevalidateCombosForProductUseCase

  beforeEach(() => {
    database = mock<PdvDatabase>()
    discounts = mock<DiscountsRepository>()
    database.run.mockImplementation(async (operation) =>
      operation({ discountsRepository: discounts } as never),
    )
    useCase = new RevalidateCombosForProductUseCase(database)
  })

  async function revalidate(
    combo: Combo,
    payload: ProductSalesConfiguration | null,
  ): Promise<readonly string[]> {
    discounts.findManyByProductId.mockResolvedValue([combo])
    return useCase.execute({
      establishmentId: 'e1',
      productId: 'p1',
      state: payload ? 'available' : 'deleted',
      configuration: payload,
    })
  }

  it('is repeat-safe when no dependent combos exist', async () => {
    const database = mock<PdvDatabase>()
    database.run.mockResolvedValue([])
    await expect(
      new RevalidateCombosForProductUseCase(database).execute({
        establishmentId: 'e1',
        productId: 'p1',
        state: 'deleted',
        configuration: null,
      }),
    ).resolves.toEqual([])
  })

  it.each<[string, DiscountComponent, ProductSalesConfiguration]>([
    ['an active Single-stock packaging', resaleComponent, configuration],
    [
      'an active packaging listed after another one',
      resaleComponent,
      {
        ...configuration,
        salePackagings: [{ ...pack, salePackagingId: 'unit', isActive: false }, pack],
      },
    ],
    [
      'an active packaging of its brand',
      { ...resaleComponent, brandId: 'kibon' },
      byBrand,
    ],
    [
      'no packaging to check, as migrated orphans',
      { ...resaleComponent, salePackagingId: undefined },
      { ...configuration, salePackagings: [] },
    ],
    ['a pre-release payload', resaleComponent, legacy],
    ['a valid Portion size and accompaniment', portionComponent, portion],
  ])('keeps a Combo on %s', async (_label, component, payload) => {
    await expect(revalidate(comboWith(component), payload)).resolves.toEqual([])

    expect(discounts.findManyByProductId).toHaveBeenCalledWith('e1', 'p1')
    expect(discounts.setStatus).not.toHaveBeenCalled()
  })

  it.each<[string, DiscountComponent, ProductSalesConfiguration | null]>([
    [
      'a deactivated Single-stock packaging',
      resaleComponent,
      { ...configuration, salePackagings: [{ ...pack, isActive: false }] },
    ],
    [
      'a removed packaging',
      resaleComponent,
      { ...configuration, salePackagings: [{ ...pack, salePackagingId: 'unit' }] },
    ],
    ['a packaging of another brand', { ...resaleComponent, brandId: 'froneri' }, byBrand],
    ['a brand packaging without a brand', resaleComponent, byBrand],
    [
      'a Single-stock packaging with a brand',
      { ...resaleComponent, brandId: 'kibon' },
      configuration,
    ],
    [
      'an inactive product',
      resaleComponent,
      { ...configuration, status: ProductStatus.Inactive },
    ],
    ['a deleted product', resaleComponent, null],
    [
      'an inactive product on a pre-release payload',
      resaleComponent,
      { ...legacy, status: ProductStatus.Inactive },
    ],
    [
      'an inactive Portion size',
      portionComponent,
      { ...portion, sizes: [{ ...portion.sizes[0], isActive: false }] },
    ],
    [
      'an inactive accompaniment',
      portionComponent,
      {
        ...portion,
        sizes: [
          {
            ...portion.sizes[0],
            accompaniments: [{ ...portion.sizes[0].accompaniments[0], isActive: false }],
          },
        ],
      },
    ],
    [
      'a product that stopped being a Portion',
      portionComponent,
      { ...portion, categories: [ProductCategory.Resale] },
    ],
    [
      'a Portion reason on a pre-release payload',
      portionComponent,
      { ...legacy, categories: [ProductCategory.Portion] },
    ],
  ])('deactivates a Combo on %s', async (_label, component, payload) => {
    const combo = comboWith(component)

    await expect(revalidate(combo, payload)).resolves.toEqual(['combo-1'])

    expect(discounts.setStatus).toHaveBeenCalledExactlyOnceWith(
      'e1',
      'combo-1',
      DiscountStatus.Inactive,
      combo.updatedAt,
    )
  })

  it.each<[string, Partial<Combo>]>([
    ['another establishment', { establishmentId: 'e2' }],
    ['an inactive status', { status: DiscountStatus.Inactive }],
    [
      'no component of the product',
      { components: [{ kind: 'resale', productId: 'other', quantity: 1 }] },
    ],
  ])('ignores a Combo with %s', async (_label, overrides) => {
    await expect(
      revalidate(comboWith(resaleComponent, overrides), null),
    ).resolves.toEqual([])

    expect(discounts.setStatus).not.toHaveBeenCalled()
  })
})
