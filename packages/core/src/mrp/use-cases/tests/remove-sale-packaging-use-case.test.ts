import { beforeEach, describe, expect, it } from 'vitest'
import { mock, mockDeep, type DeepMockProxy, type MockProxy } from 'vitest-mock-extended'

import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import { ProductFaker, SalePackagingFaker } from '#mrp/domain/entities/fakers/index.ts'
import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'
import { ProductSalesConfigurationChangedEvent } from '#mrp/domain/events/product-sales-configuration-changed-event.ts'
import { ProductSalesConfigurationSourceFaker } from '#mrp/domain/structures/fakers/index.ts'
import { ProductCategory, ProductStockControl } from '#mrp/domain/structures/index.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import { AuthorizationError, NotFoundError } from '#shared/domain/errors/index.ts'
import { RemoveSalePackagingUseCase } from '#mrp/use-cases/remove-sale-packaging-use-case.ts'

const establishmentId = 'establishment-1'
const actor = { id: 'manager-1', establishmentId, profile: UserProfile.Manager }
const product = ProductFaker.fake({
  id: 'single-1',
  establishmentId,
  categories: [ProductCategory.Resale],
  stockControl: ProductStockControl.Single,
})
const unit = SalePackagingFaker.fake({
  id: 'unit',
  establishmentId,
  productId: product.id,
})
const pack = SalePackagingFaker.fake({
  id: 'pack',
  establishmentId,
  productId: product.id,
  name: 'Pack com 6',
  quantity: 6,
  price: 21,
  position: 1,
})

describe('Remove Sale Packaging Use Case', () => {
  let database: MockProxy<MrpDatabase>
  let scope: DeepMockProxy<MrpDatabaseRepositories>
  let useCase: RemoveSalePackagingUseCase
  let salePackagings: SalePackaging[]

  beforeEach(() => {
    database = mock<MrpDatabase>()
    scope = mockDeep<MrpDatabaseRepositories>()
    database.run.mockImplementation(async (operation) => operation(scope))
    salePackagings = [unit, pack]
    scope.productsRepository.findById.mockResolvedValue(product)
    scope.salePackagingsRepository.findById.mockImplementation(
      async (_establishment, _productId, salePackagingId) =>
        salePackagings.find((item) => item.id === salePackagingId),
    )
    scope.salePackagingsRepository.findManyByProductAndBrand.mockImplementation(
      async () => salePackagings,
    )
    scope.salePackagingsRepository.remove.mockImplementation(
      async (_establishment, _productId, salePackagingId) => {
        salePackagings = salePackagings.filter((item) => item.id !== salePackagingId)
      },
    )
    scope.productSalesConfigurationSourcesRepository.findManyByProductIds.mockImplementation(
      async () => [
        ProductSalesConfigurationSourceFaker.fake({ product, salePackagings }),
      ],
    )
    useCase = new RemoveSalePackagingUseCase(database)
  })

  it('removes the packaging and returns the remaining pricing', async () => {
    const result = await useCase.execute({
      actor,
      productId: product.id,
      salePackagingId: pack.id,
    })

    expect(scope.productsRepository.findById).toHaveBeenCalledWith(
      establishmentId,
      product.id,
    )
    expect(scope.salePackagingsRepository.findById).toHaveBeenCalledWith(
      establishmentId,
      product.id,
      pack.id,
    )
    expect(scope.salePackagingsRepository.remove).toHaveBeenCalledExactlyOnceWith(
      establishmentId,
      product.id,
      pack.id,
    )
    expect(result.salePackagingLists).toEqual([
      { isPrimaryBrand: false, salePackagings: [unit] },
    ])
  })

  it('publishes the sales configuration without the removed packaging', async () => {
    await useCase.execute({ actor, productId: product.id, salePackagingId: pack.id })

    expect(
      scope.productSalesConfigurationSourcesRepository.findManyByProductIds,
    ).toHaveBeenCalledExactlyOnceWith(establishmentId, [product.id])
    expect(scope.eventsRepository.add).toHaveBeenCalledExactlyOnceWith(
      expect.any(ProductSalesConfigurationChangedEvent),
    )
    const [[event]] = scope.eventsRepository.add.mock.calls
    expect((event as ProductSalesConfigurationChangedEvent).payload).toMatchObject({
      establishmentId,
      productId: product.id,
      state: 'available',
      configuration: { salePackagings: [{ salePackagingId: unit.id }] },
    })
    expect(
      (event as ProductSalesConfigurationChangedEvent).payload.configuration
        ?.salePackagings,
    ).toHaveLength(1)
  })

  it.each([
    ['an unknown packaging', undefined],
    [
      'a packaging of another establishment',
      { ...pack, establishmentId: 'foreign-establishment' },
    ],
    ['a packaging of another product', { ...pack, productId: 'other-product' }],
  ])('hides %s', async (_name, salePackaging) => {
    scope.salePackagingsRepository.findById.mockResolvedValue(salePackaging)

    const rejection = expect(
      useCase.execute({ actor, productId: product.id, salePackagingId: pack.id }),
    ).rejects

    await rejection.toBeInstanceOf(NotFoundError)
    await rejection.toThrow('Embalagem de venda não encontrada.')
    expect(scope.salePackagingsRepository.remove).not.toHaveBeenCalled()
    expect(scope.eventsRepository.add).not.toHaveBeenCalled()
  })

  it.each([
    ['an unknown product', undefined],
    [
      'a product of another establishment',
      { ...product, establishmentId: 'foreign-establishment' },
    ],
  ])('hides %s', async (_name, found) => {
    scope.productsRepository.findById.mockResolvedValue(found)

    const rejection = expect(
      useCase.execute({ actor, productId: product.id, salePackagingId: pack.id }),
    ).rejects

    await rejection.toBeInstanceOf(NotFoundError)
    await rejection.toThrow('Produto não encontrado.')
    expect(scope.salePackagingsRepository.remove).not.toHaveBeenCalled()
  })

  it('limits removal to Managers', async () => {
    const rejection = expect(
      useCase.execute({
        actor: { ...actor, profile: UserProfile.Operator },
        productId: product.id,
        salePackagingId: pack.id,
      }),
    ).rejects

    await rejection.toBeInstanceOf(AuthorizationError)
    await rejection.toThrow('Somente gestores podem remover embalagens de venda.')
    expect(database.run).not.toHaveBeenCalled()
  })
})
