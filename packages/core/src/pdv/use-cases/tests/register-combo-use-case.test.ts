import { beforeEach, describe, expect, it } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'
import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import { ProductStockControl } from '#mrp/domain/structures/product-stock-control.ts'
import { ComboFaker } from '#pdv/domain/entities/fakers/combo-faker.ts'
import { DiscountCreatedEvent } from '#pdv/domain/events/discount-created-event.ts'
import type { DiscountComponent } from '#pdv/domain/structures/discount-component.ts'
import { SalesCatalogProductFaker } from '#pdv/domain/structures/fakers/index.ts'
import type { SalesCatalogSalePackaging } from '#pdv/domain/structures/sales-catalog-sale-packaging.ts'
import type { DiscountsRepository } from '#pdv/interfaces/discounts-repository.ts'
import type { PdvDatabase } from '#pdv/interfaces/pdv-database.ts'
import type { SalesCatalogProvider } from '#pdv/interfaces/sales-catalog-provider.ts'
import { BadRequestError } from '#shared/domain/errors/index.ts'
import type { EventsRepository } from '#shared/interfaces/events-repository.ts'
import { RegisterComboUseCase } from '#pdv/use-cases/register-combo-use-case.ts'

const actor = { establishmentId: 'e1', profile: UserProfile.Operator }
const manager = { establishmentId: 'e1', profile: UserProfile.Manager }
const _expectedUpdatedAt = new Date('2026-01-01T00:00:00.000Z')
const MISSING_PACKAGING =
  'Escolha uma embalagem de venda ativa para cada produto de revenda do combo.'

const pack: SalesCatalogSalePackaging = {
  salePackagingId: 'pack',
  name: 'Pack com 6',
  quantity: 6,
  basePrice: 21,
  isActive: true,
  isAvailable: false,
}

const water = SalesCatalogProductFaker.fake({
  productId: 'p1',
  name: 'Água',
  salePackagings: [pack, { ...pack, salePackagingId: 'inactive', isActive: false }],
})

const iceCream = SalesCatalogProductFaker.fake({
  productId: 'p2',
  name: 'Picolé',
  stockControl: ProductStockControl.ByBrand,
  salePackagings: [],
  resaleBrands: [
    {
      brandId: 'kibon',
      name: 'Kibon',
      isActive: true,
      isAvailable: true,
      salePackagings: [{ ...pack, salePackagingId: 'unit', name: 'Unidade' }],
    },
    {
      brandId: 'froneri',
      name: 'Froneri',
      isActive: false,
      isAvailable: false,
      salePackagings: [{ ...pack, salePackagingId: 'froneri-unit' }],
    },
  ],
})

const components: readonly DiscountComponent[] = [
  { kind: 'resale', productId: 'p1', quantity: 1, salePackagingId: 'pack' },
  {
    kind: 'resale',
    productId: 'p2',
    quantity: 2,
    brandId: 'kibon',
    salePackagingId: 'unit',
  },
]

describe('RegisterComboUseCase', () => {
  let database: MockProxy<PdvDatabase>
  let catalog: MockProxy<SalesCatalogProvider>
  let discounts: MockProxy<DiscountsRepository>
  let events: MockProxy<EventsRepository>
  beforeEach(() => {
    database = mock<PdvDatabase>()
    catalog = mock<SalesCatalogProvider>()
    discounts = mock<DiscountsRepository>()
    events = mock<EventsRepository>()
    database.run.mockImplementation(async (operation) =>
      operation({
        discountsRepository: discounts,
        eventsRepository: events,
      } as never),
    )
    catalog.findByProductIds.mockResolvedValue([water, iceCream])
    discounts.add.mockImplementation(async (combo) => ComboFaker.fake(combo))
  })
  it('rejects non-manager actors before infrastructure access', async () => {
    const useCase = new RegisterComboUseCase(database, catalog)
    await expect(
      useCase.execute({
        actor,
        name: 'Combo',
        status: 'active',
        fixedPrice: 1,
        components: [
          { kind: 'resale', productId: 'p1', quantity: 1 },
          { kind: 'resale', productId: 'p2', quantity: 1 },
        ],
      }),
    ).rejects.toBeInstanceOf(Error)
    expect(database.run).not.toHaveBeenCalled()
  })

  it('saves each Resale component with its packaging and describes it', async () => {
    const useCase = new RegisterComboUseCase(database, catalog)

    const result = await useCase.execute({
      actor: manager,
      name: ' Combo ',
      status: 'active',
      fixedPrice: 40,
      components,
    })

    expect(discounts.add).toHaveBeenCalledWith({
      establishmentId: 'e1',
      name: 'Combo',
      status: 'active',
      fixedPrice: 40,
      components,
    })
    expect(events.add).toHaveBeenCalledWith(expect.any(DiscountCreatedEvent))
    expect(result.components).toMatchObject([
      { configurationName: 'Pack com 6', unitPrice: 21, validity: 'valid' },
      { configurationName: 'Kibon · Unidade', unitPrice: 21, validity: 'valid' },
    ])
    expect(result.normalPrice).toBe(63)
    expect(result.savings).toBe(23)
  })

  it.each<[string, DiscountComponent]>([
    ['without a packaging', { kind: 'resale', productId: 'p1', quantity: 1 }],
    [
      'with an inactive packaging',
      { kind: 'resale', productId: 'p1', quantity: 1, salePackagingId: 'inactive' },
    ],
    [
      'with a brand on a Single-stock product',
      {
        kind: 'resale',
        productId: 'p1',
        quantity: 1,
        brandId: 'kibon',
        salePackagingId: 'pack',
      },
    ],
    [
      'with a packaging of another product',
      { kind: 'resale', productId: 'p1', quantity: 1, salePackagingId: 'unit' },
    ],
    [
      'with a packaging of an inactive brand',
      {
        kind: 'resale',
        productId: 'p2',
        quantity: 1,
        brandId: 'froneri',
        salePackagingId: 'froneri-unit',
      },
    ],
    [
      'with a packaging of another brand',
      {
        kind: 'resale',
        productId: 'p2',
        quantity: 1,
        brandId: 'kibon',
        salePackagingId: 'froneri-unit',
      },
    ],
    [
      'without the By-brand brand',
      { kind: 'resale', productId: 'p2', quantity: 1, salePackagingId: 'unit' },
    ],
    [
      'of an unknown product',
      { kind: 'resale', productId: 'p3', quantity: 1, salePackagingId: 'pack' },
    ],
  ])('rejects a component %s, even on an inactive Combo', async (_label, component) => {
    const useCase = new RegisterComboUseCase(database, catalog)
    const other = components.find((item) => item.productId !== component.productId)

    await expect(
      useCase.execute({
        actor: manager,
        name: 'Combo',
        status: 'inactive',
        fixedPrice: 10,
        components: [component, other as DiscountComponent],
      }),
    ).rejects.toThrow(new BadRequestError(MISSING_PACKAGING))

    expect(discounts.add).not.toHaveBeenCalled()
  })

  it('asks no packaging of a Portion component', async () => {
    const useCase = new RegisterComboUseCase(database, catalog)

    await useCase.execute({
      actor: manager,
      name: 'Combo',
      status: 'inactive',
      fixedPrice: 10,
      components: [
        components[0],
        {
          kind: 'portion',
          productId: 'p3',
          quantity: 1,
          sizeId: 'size-1',
          accompanimentIds: [],
        },
      ],
    })

    expect(discounts.add).toHaveBeenCalledOnce()
  })
})
