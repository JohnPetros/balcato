import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'
import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import { ProductStockControl } from '#mrp/domain/structures/product-stock-control.ts'
import { ComboFaker } from '#pdv/domain/entities/fakers/combo-faker.ts'
import type { DiscountComponent } from '#pdv/domain/structures/discount-component.ts'
import type { DiscountStatus } from '#pdv/domain/structures/discount-status.ts'
import { SalesCatalogProductFaker } from '#pdv/domain/structures/fakers/index.ts'
import type { DiscountType } from '#pdv/domain/structures/discount-type.ts'
import type { PdvDatabase } from '#pdv/interfaces/pdv-database.ts'
import type { SalesCatalogProvider } from '#pdv/interfaces/sales-catalog-provider.ts'
import { AuthorizationError, BadRequestError } from '#shared/domain/errors/index.ts'
import { ListCombosUseCase } from '#pdv/use-cases/list-combos-use-case.ts'

const actor = { establishmentId: 'e1', profile: UserProfile.Operator }
const _expectedUpdatedAt = new Date('2026-01-01T00:00:00.000Z')
describe('List Combos Use Case', () => {
  let database: MockProxy<PdvDatabase>
  let catalog: MockProxy<SalesCatalogProvider>
  let findPage: ReturnType<typeof vi.fn>
  beforeEach(() => {
    database = mock<PdvDatabase>()
    catalog = mock<SalesCatalogProvider>()
    findPage = vi.fn(async () => ({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 0,
    }))
    database.run.mockImplementation(async (operation) =>
      operation({
        discountsRepository: {
          findPage,
        },
      } as never),
    )
  })
  it('allows Operators to list discounts scoped to their establishment', async () => {
    const useCase = new ListCombosUseCase(database, catalog)
    await expect(
      useCase.execute({ actor, page: 1, pageSize: 10 }),
    ).resolves.toMatchObject({
      items: [],
      page: 1,
      total: 0,
    })
    expect(database.run).toHaveBeenCalledOnce()
    expect(findPage).toHaveBeenCalledWith(
      {
        establishmentId: 'e1',
        search: undefined,
        type: undefined,
        status: undefined,
        page: 1,
        pageSize: 10,
      },
      undefined,
    )
  })

  it('uses default pagination when it is omitted', async () => {
    await new ListCombosUseCase(database, catalog).execute({ actor })

    expect(findPage).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 20 }),
      undefined,
    )
  })

  it('uses the rounded accompaniment price per portion without multiplying consumption again', async () => {
    const combo = ComboFaker.fake({
      establishmentId: actor.establishmentId,
      fixedPrice: 10,
      components: [
        {
          kind: 'portion',
          productId: 'portion-1',
          quantity: 1,
          sizeId: 'size-1',
          accompanimentIds: ['accompaniment-1'],
        },
        {
          kind: 'resale',
          productId: 'resale-1',
          quantity: 1,
          salePackagingId: 'unit',
        },
      ],
    })
    findPage.mockResolvedValue({
      items: [combo],
      page: 1,
      pageSize: 10,
      total: 1,
      totalPages: 1,
    })
    catalog.findByProductIds.mockResolvedValue([
      {
        productId: 'portion-1',
        name: 'Portion',
        kind: 'portion',
        stockControl: ProductStockControl.Single,
        isActive: true,
        isAvailable: true,
        resaleBrands: [],
        salePackagings: [],
        sizes: [
          {
            sizeId: 'size-1',
            name: 'Regular',
            quantity: 1,
            basePrice: 10,
            isActive: true,
            isAvailable: true,
            accompaniments: [
              {
                accompanimentId: 'accompaniment-1',
                name: 'Topping',
                type: 'Toppings',
                quantityPerPortion: 2.5,
                basePrice: 0.08,
                isActive: true,
                isAvailable: true,
              },
            ],
          },
        ],
      },
      {
        productId: 'resale-1',
        name: 'Drink',
        kind: 'resale',
        stockControl: ProductStockControl.Single,
        isActive: true,
        isAvailable: true,
        salePackagings: [
          {
            salePackagingId: 'unit',
            name: 'Unidade',
            quantity: 1,
            basePrice: 2,
            isActive: true,
            isAvailable: true,
          },
        ],
        resaleBrands: [],
        sizes: [],
      },
    ])

    const result = await new ListCombosUseCase(database, catalog).execute({ actor })

    expect(result.items[0]).toMatchObject({
      normalPrice: 12.08,
      savings: 2.08,
      components: [
        { unitPrice: 10.08, subtotal: 10.08, validity: 'valid' },
        { unitPrice: 2, subtotal: 2, validity: 'valid' },
      ],
    })
    expect(catalog.findByProductIds).toHaveBeenCalledWith(actor.establishmentId, [
      'portion-1',
      'resale-1',
    ])
  })

  it('accepts the minimum and maximum page sizes', async () => {
    const useCase = new ListCombosUseCase(database, catalog)

    await useCase.execute({ actor, pageSize: 1 })
    await useCase.execute({ actor, pageSize: 50 })

    expect(findPage).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ pageSize: 1 }),
      undefined,
    )
    expect(findPage).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ pageSize: 50 }),
      undefined,
    )
  })

  it('trims a search before looking up products and querying combos', async () => {
    catalog.findProductIdsByName.mockResolvedValue(['product-1'])

    await new ListCombosUseCase(database, catalog).execute({
      actor,
      search: '  pizza  ',
    })

    expect(catalog.findProductIdsByName).toHaveBeenCalledWith('e1', 'pizza')
    expect(findPage).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'pizza', page: 1, pageSize: 20 }),
      ['product-1'],
    )
  })

  it.each([
    ['zero page', { page: 0 }],
    ['fractional page', { page: 1.5 }],
    ['zero page size', { pageSize: 0 }],
    ['fractional page size', { pageSize: 1.5 }],
    ['page size above the limit', { pageSize: 51 }],
  ])('rejects %s before querying', async (_label, pagination) => {
    await expect(
      new ListCombosUseCase(database, catalog).execute({ actor, ...pagination }),
    ).rejects.toThrow(BadRequestError)

    expect(database.run).not.toHaveBeenCalled()
  })

  it('rejects actors who cannot manage combos before querying', async () => {
    await expect(
      new ListCombosUseCase(database, catalog).execute({
        actor: { ...actor, profile: 'guest' as UserProfile },
      }),
    ).rejects.toBeInstanceOf(AuthorizationError)

    expect(database.run).not.toHaveBeenCalled()
  })

  it.each<
    [string, { search?: string; type?: DiscountType; status?: DiscountStatus }, string]
  >([
    [
      'too long search',
      { search: 'x'.repeat(121) },
      'A busca deve ter no máximo 120 caracteres.',
    ],
    [
      'invalid discount type',
      { type: 'invalid' as DiscountType },
      'O tipo de desconto é inválido.',
    ],
    [
      'invalid discount status',
      { status: 'invalid' as DiscountStatus },
      'O status do combo é inválido.',
    ],
  ])('rejects %s before querying', async (_label, filters, errorMessage) => {
    await expect(
      new ListCombosUseCase(database, catalog).execute({ actor, ...filters }),
    ).rejects.toThrow(errorMessage)

    expect(database.run).not.toHaveBeenCalled()
    expect(catalog.findProductIdsByName).not.toHaveBeenCalled()
  })

  it.each<[string, DiscountComponent, string, number, string]>([
    [
      'a Single-stock packaging',
      { kind: 'resale', productId: 'water', quantity: 1, salePackagingId: 'pack' },
      'Pack com 6',
      21,
      'valid',
    ],
    [
      'a brand packaging',
      {
        kind: 'resale',
        productId: 'ice-cream',
        quantity: 1,
        brandId: 'kibon',
        salePackagingId: 'case',
      },
      'Kibon · Caixa com 12',
      60,
      'valid',
    ],
    [
      'an inactive packaging',
      { kind: 'resale', productId: 'water', quantity: 1, salePackagingId: 'old' },
      'Fardo',
      0,
      'invalid',
    ],
    [
      'a migrated component without a packaging',
      { kind: 'resale', productId: 'water', quantity: 1 },
      'Configuração indisponível',
      0,
      'invalid',
    ],
    [
      'a migrated brand component without a packaging',
      { kind: 'resale', productId: 'ice-cream', quantity: 1, brandId: 'kibon' },
      'Kibon',
      0,
      'invalid',
    ],
    [
      'a packaging of a Single-stock product asked by brand',
      {
        kind: 'resale',
        productId: 'water',
        quantity: 1,
        brandId: 'kibon',
        salePackagingId: 'pack',
      },
      'Configuração indisponível',
      0,
      'invalid',
    ],
    [
      'a packaging on a product that became a Portion',
      { kind: 'resale', productId: 'portion', quantity: 1, salePackagingId: 'pack' },
      'Pack com 6',
      0,
      'invalid',
    ],
  ])(
    'describes %s',
    async (_label, component, configurationName, unitPrice, validity) => {
      const pack = {
        salePackagingId: 'pack',
        name: 'Pack com 6',
        quantity: 6,
        basePrice: 21,
        isActive: true,
        isAvailable: true,
      }
      findPage.mockResolvedValue({
        items: [ComboFaker.fake({ components: [component] })],
        page: 1,
        pageSize: 10,
        total: 1,
        totalPages: 1,
      })
      catalog.findByProductIds.mockResolvedValue([
        SalesCatalogProductFaker.fake({
          productId: 'water',
          salePackagings: [
            pack,
            { ...pack, salePackagingId: 'old', name: 'Fardo', isActive: false },
          ],
        }),
        SalesCatalogProductFaker.fake({
          productId: 'portion',
          kind: 'portion',
          salePackagings: [pack],
        }),
        SalesCatalogProductFaker.fake({
          productId: 'ice-cream',
          stockControl: ProductStockControl.ByBrand,
          salePackagings: [],
          resaleBrands: [
            {
              brandId: 'kibon',
              name: 'Kibon',
              isActive: true,
              isAvailable: true,
              salePackagings: [
                { ...pack, salePackagingId: 'case', name: 'Caixa com 12', basePrice: 60 },
              ],
            },
          ],
        }),
      ])

      const result = await new ListCombosUseCase(database, catalog).execute({ actor })

      expect(result.items[0].components[0]).toMatchObject({
        configurationName,
        unitPrice,
        subtotal: unitPrice,
        validity,
      })
    },
  )
})
