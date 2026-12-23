import { beforeEach, describe, expect, it } from 'vitest'
import { mock, mockDeep, type DeepMockProxy, type MockProxy } from 'vitest-mock-extended'

import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import {
  BrandFaker,
  ProductFaker,
  SalePackagingFaker,
} from '#mrp/domain/entities/fakers/index.ts'
import { ProductUnit } from '#mrp/domain/structures/product-unit.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from '#shared/domain/errors/index.ts'
import { PreviewProductUnitChangeUseCase } from '#mrp/use-cases/preview-product-unit-change-use-case.ts'

const product = ProductFaker.fake({
  id: 'p1',
  establishmentId: 'e1',
  unit: ProductUnit.Gram,
})
const manager = { id: 'u1', establishmentId: 'e1', profile: UserProfile.Manager }

describe('Preview Product Unit Change Use Case', () => {
  let database: MockProxy<MrpDatabase>
  let scope: DeepMockProxy<MrpDatabaseRepositories>
  let useCase: PreviewProductUnitChangeUseCase

  beforeEach(() => {
    database = mock<MrpDatabase>()
    scope = mockDeep<MrpDatabaseRepositories>()
    database.run.mockImplementation(async (operation) => operation(scope))
    scope.productsRepository.findById.mockResolvedValue(product)
    scope.brandsRepository.findManyByProductId.mockResolvedValue([
      {
        id: 'b2',
        productId: 'p1',
        name: 'Zeta',
        packageQuantity: 1,
        packagePrice: 1,
        isPrimary: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'b1',
        productId: 'p1',
        name: 'Alpha',
        packageQuantity: 1,
        packagePrice: 1,
        isPrimary: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ])
    scope.stockBalancesRepository.countByProductId.mockResolvedValue(3)
    scope.recipesRepository.countByProductId.mockResolvedValue(1)
    scope.recipeIngredientsRepository.countByIngredientProductId.mockResolvedValue(2)
    scope.productSizesRepository.countByProductId.mockResolvedValue(4)
    scope.productAccompanimentsRepository.countByAccompanimentProductId.mockResolvedValue(
      5,
    )
    scope.salePackagingsRepository.findManyByProductId.mockResolvedValue([])
    useCase = new PreviewProductUnitChangeUseCase(database)
  })

  it('returns all affected current records without conversion factors', async () => {
    await expect(
      useCase.execute({
        actor: manager,
        productId: product.id,
        input: { targetUnit: ProductUnit.Kilogram },
      }),
    ).resolves.toEqual({
      currentUnit: ProductUnit.Gram,
      targetUnit: ProductUnit.Kilogram,
      affected: {
        balances: 3,
        brands: [
          { brandId: 'b1', brandName: 'Alpha' },
          { brandId: 'b2', brandName: 'Zeta' },
        ],
        recipeYields: 1,
        recipeIngredients: 2,
        sizes: 4,
        salePackagings: [],
        accompanimentLinks: 5,
        hasIdealStock: true,
        hasCurrentUnitCost: true,
      },
    })

    scope.productsRepository.findById.mockResolvedValue({
      ...product,
      unit: ProductUnit.Unit,
      idealStock: undefined,
      currentUnitCost: undefined,
    })
    const preview = await useCase.execute({
      actor: manager,
      productId: product.id,
      input: { targetUnit: ProductUnit.Liter },
    })
    expect(preview).toEqual({
      currentUnit: ProductUnit.Unit,
      targetUnit: ProductUnit.Liter,
      affected: {
        balances: 3,
        brands: [
          { brandId: 'b1', brandName: 'Alpha' },
          { brandId: 'b2', brandName: 'Zeta' },
        ],
        recipeYields: 1,
        recipeIngredients: 2,
        sizes: 4,
        salePackagings: [],
        accompanimentLinks: 5,
        hasIdealStock: false,
        hasCurrentUnitCost: false,
      },
    })
  })

  it('lists unbranded sale packagings in list order with their quantities', async () => {
    scope.brandsRepository.findManyByProductId.mockResolvedValue([])
    scope.salePackagingsRepository.findManyByProductId.mockResolvedValue(
      [
        { id: 'unit', name: 'Unidade', quantity: 250 },
        { id: 'pack', name: 'Pack com 6', quantity: 1500, isActive: false },
        { id: 'foreign', name: 'Foreign', quantity: 1, establishmentId: 'e2' },
        { id: 'other', name: 'Other', quantity: 1, productId: 'p2' },
      ].map((overrides) =>
        SalePackagingFaker.fake({
          establishmentId: 'e1',
          productId: 'p1',
          ...overrides,
        }),
      ),
    )

    const preview = await useCase.execute({
      actor: manager,
      productId: product.id,
      input: { targetUnit: ProductUnit.Kilogram },
    })

    expect(preview.affected.salePackagings).toStrictEqual([
      { salePackagingId: 'unit', name: 'Unidade', quantity: 250 },
      { salePackagingId: 'pack', name: 'Pack com 6', quantity: 1500 },
    ])
    expect(scope.salePackagingsRepository.findManyByProductId).toHaveBeenCalledWith(
      'e1',
      'p1',
    )
  })

  it('groups sale packagings by brand in the listed brand order', async () => {
    scope.salePackagingsRepository.findManyByProductId.mockResolvedValue(
      [
        { id: 'zeta-unit', brandId: 'b2', quantity: 1 },
        { id: 'alpha-unit', brandId: 'b1', quantity: 2 },
        { id: 'zeta-case', brandId: 'b2', name: 'Caixa', quantity: 12 },
        { id: 'alpha-case', brandId: 'b1', name: 'Caixa', quantity: 24 },
      ].map((overrides) =>
        SalePackagingFaker.fake({
          establishmentId: 'e1',
          productId: 'p1',
          ...overrides,
        }),
      ),
    )

    const preview = await useCase.execute({
      actor: manager,
      productId: product.id,
      input: { targetUnit: ProductUnit.Kilogram },
    })

    expect(preview.affected.salePackagings).toStrictEqual([
      { salePackagingId: 'alpha-unit', name: 'Unidade', brandName: 'Alpha', quantity: 2 },
      { salePackagingId: 'alpha-case', name: 'Caixa', brandName: 'Alpha', quantity: 24 },
      { salePackagingId: 'zeta-unit', name: 'Unidade', brandName: 'Zeta', quantity: 1 },
      { salePackagingId: 'zeta-case', name: 'Caixa', brandName: 'Zeta', quantity: 12 },
    ])
  })

  it('orders the brands of the product by name, ignoring case and spaces', async () => {
    const brands = [
      { id: 'b5', name: 'zeta' },
      { id: 'b3', name: '  Delta' },
      { id: 'b1', name: 'Alpha ' },
      { id: 'b6', name: 'Another', productId: 'p2' },
      { id: 'b2', name: 'alpha' },
      { id: 'b4', name: 'Gama' },
    ].map((overrides) => BrandFaker.fake({ productId: 'p1', ...overrides }))

    for (const listed of [brands, [...brands].reverse()]) {
      scope.brandsRepository.findManyByProductId.mockResolvedValue(listed)

      const preview = await useCase.execute({
        actor: manager,
        productId: product.id,
        input: { targetUnit: ProductUnit.Kilogram },
      })

      expect(preview.affected.brands.map(({ brandId }) => brandId)).toEqual([
        'b1',
        'b2',
        'b3',
        'b4',
        'b5',
      ])
    }
  })

  it('rejects same-unit, foreign, invalid-unit, and operator requests', async () => {
    await expect(
      useCase.execute({
        actor: manager,
        productId: product.id,
        input: { targetUnit: ProductUnit.Gram },
      }),
    ).rejects.toBeInstanceOf(BadRequestError)
    await expect(
      useCase.execute({
        actor: manager,
        productId: product.id,
        input: { targetUnit: 'invalid' as ProductUnit },
      }),
    ).rejects.toBeInstanceOf(BadRequestError)
    scope.productsRepository.findById.mockResolvedValue(undefined)
    await expect(
      useCase.execute({
        actor: manager,
        productId: product.id,
        input: { targetUnit: ProductUnit.Kilogram },
      }),
    ).rejects.toBeInstanceOf(NotFoundError)
    await expect(
      useCase.execute({
        actor: { ...manager, profile: UserProfile.Operator },
        productId: product.id,
        input: { targetUnit: ProductUnit.Kilogram },
      }),
    ).rejects.toBeInstanceOf(AuthorizationError)
  })
})
