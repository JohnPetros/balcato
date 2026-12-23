import { beforeEach, describe, expect, it } from 'vitest'
import { mock, mockDeep, type DeepMockProxy, type MockProxy } from 'vitest-mock-extended'

import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import { ProductFaker, SalePackagingFaker } from '#mrp/domain/entities/fakers/index.ts'
import { ProductCategory } from '#mrp/domain/structures/index.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import type { SalePackagingCombosProvider } from '#mrp/interfaces/sale-packaging-combos-provider.ts'
import { DiscountStatus } from '#pdv/domain/structures/discount-status.ts'
import { AuthorizationError, NotFoundError } from '#shared/domain/errors/index.ts'
import { GetSalePackagingRemovalImpactUseCase } from '#mrp/use-cases/get-sale-packaging-removal-impact-use-case.ts'

const establishmentId = 'establishment-1'
const actor = { id: 'manager-1', establishmentId, profile: UserProfile.Manager }
const product = ProductFaker.fake({
  id: 'single-1',
  establishmentId,
  categories: [ProductCategory.Resale],
})
const salePackaging = SalePackagingFaker.fake({
  id: 'pack',
  establishmentId,
  productId: product.id,
  name: 'Pack com 6',
})
const combos = [
  { discountId: 'combo-1', name: 'Combo lanche', status: DiscountStatus.Active },
  { discountId: 'combo-2', name: 'Combo festa', status: DiscountStatus.Active },
]
const request = { actor, productId: product.id, salePackagingId: salePackaging.id }

describe('Get Sale Packaging Removal Impact Use Case', () => {
  let database: MockProxy<MrpDatabase>
  let scope: DeepMockProxy<MrpDatabaseRepositories>
  let combosProvider: MockProxy<SalePackagingCombosProvider>
  let useCase: GetSalePackagingRemovalImpactUseCase

  beforeEach(() => {
    database = mock<MrpDatabase>()
    scope = mockDeep<MrpDatabaseRepositories>()
    combosProvider = mock<SalePackagingCombosProvider>()
    database.run.mockImplementation(async (operation) => operation(scope))
    scope.productsRepository.findById.mockResolvedValue(product)
    scope.salePackagingsRepository.findById.mockResolvedValue(salePackaging)
    combosProvider.findCombosRequiring.mockResolvedValue(combos)
    useCase = new GetSalePackagingRemovalImpactUseCase(database, combosProvider)
  })

  it('names the packaging and lists the Combos that require it', async () => {
    await expect(useCase.execute(request)).resolves.toEqual({
      salePackagingName: 'Pack com 6',
      combos,
    })

    expect(scope.productsRepository.findById).toHaveBeenCalledWith(
      establishmentId,
      product.id,
    )
    expect(scope.salePackagingsRepository.findById).toHaveBeenCalledWith(
      establishmentId,
      product.id,
      salePackaging.id,
    )
    expect(combosProvider.findCombosRequiring).toHaveBeenCalledExactlyOnceWith({
      establishmentId,
      productId: product.id,
      salePackagingId: salePackaging.id,
    })
    expect(scope.salePackagingsRepository.remove).not.toHaveBeenCalled()
  })

  it('returns no Combos when none requires the packaging', async () => {
    combosProvider.findCombosRequiring.mockResolvedValue([])

    await expect(useCase.execute(request)).resolves.toEqual({
      salePackagingName: 'Pack com 6',
      combos: [],
    })
  })

  it.each([
    ['an unknown packaging', undefined],
    [
      'a packaging of another establishment',
      { ...salePackaging, establishmentId: 'foreign-establishment' },
    ],
    ['a packaging of another product', { ...salePackaging, productId: 'other' }],
  ])('hides %s', async (_name, found) => {
    scope.salePackagingsRepository.findById.mockResolvedValue(found)

    const rejection = expect(useCase.execute(request)).rejects

    await rejection.toBeInstanceOf(NotFoundError)
    await rejection.toThrow('Embalagem de venda não encontrada.')
    expect(combosProvider.findCombosRequiring).not.toHaveBeenCalled()
  })

  it.each([
    ['an unknown product', undefined],
    [
      'a product of another establishment',
      { ...product, establishmentId: 'foreign-establishment' },
    ],
  ])('hides %s', async (_name, found) => {
    scope.productsRepository.findById.mockResolvedValue(found)

    const rejection = expect(useCase.execute(request)).rejects

    await rejection.toBeInstanceOf(NotFoundError)
    await rejection.toThrow('Produto não encontrado.')
    expect(combosProvider.findCombosRequiring).not.toHaveBeenCalled()
  })

  it('limits the impact to Managers', async () => {
    const rejection = expect(
      useCase.execute({
        ...request,
        actor: { ...actor, profile: UserProfile.Operator },
      }),
    ).rejects

    await rejection.toBeInstanceOf(AuthorizationError)
    await rejection.toThrow(
      'Somente gestores podem consultar a remoção de embalagens de venda.',
    )
    expect(database.run).not.toHaveBeenCalled()
    expect(combosProvider.findCombosRequiring).not.toHaveBeenCalled()
  })
})
