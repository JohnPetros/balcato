import { beforeEach, describe, expect, it } from 'vitest'
import { mock, mockDeep, type DeepMockProxy, type MockProxy } from 'vitest-mock-extended'

import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import {
  BrandFaker,
  ProductFaker,
  SalePackagingFaker,
} from '#mrp/domain/entities/fakers/index.ts'
import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'
import { ProductSalesConfigurationChangedEvent } from '#mrp/domain/events/product-sales-configuration-changed-event.ts'
import { ProductSalesConfigurationSourceFaker } from '#mrp/domain/structures/fakers/index.ts'
import {
  ProductCategory,
  ProductStockControl,
  type UpdateSalePackagingInput,
} from '#mrp/domain/structures/index.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import {
  AuthorizationError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '#shared/domain/errors/index.ts'
import { UpdateSalePackagingUseCase } from '#mrp/use-cases/update-sale-packaging-use-case.ts'

const establishmentId = 'establishment-1'
const actor = { id: 'manager-1', establishmentId, profile: UserProfile.Manager }
const singleProduct = ProductFaker.fake({
  id: 'single-1',
  establishmentId,
  categories: [ProductCategory.Resale],
  stockControl: ProductStockControl.Single,
})
const byBrandProduct = ProductFaker.fake({
  id: 'by-brand-1',
  establishmentId,
  categories: [ProductCategory.Resale],
  stockControl: ProductStockControl.ByBrand,
})
const brand = BrandFaker.fake({ id: 'brand-1', productId: byBrandProduct.id })
const otherBrand = BrandFaker.fake({ id: 'brand-2', productId: byBrandProduct.id })
const unit = SalePackagingFaker.fake({
  id: 'unit',
  establishmentId,
  productId: singleProduct.id,
  name: 'Unidade',
  quantity: 1,
  price: 4,
})
const pack = SalePackagingFaker.fake({
  id: 'pack',
  establishmentId,
  productId: singleProduct.id,
  name: 'Pack com 6',
  quantity: 6,
  price: 21,
  isActive: false,
  position: 1,
})
const brandedUnit = SalePackagingFaker.fake({
  id: 'branded-unit',
  establishmentId,
  productId: byBrandProduct.id,
  brandId: brand.id,
  name: 'Unidade',
})
const otherBrandCase = SalePackagingFaker.fake({
  id: 'other-brand-case',
  establishmentId,
  productId: byBrandProduct.id,
  brandId: otherBrand.id,
  name: 'Caixa',
})

describe('Update Sale Packaging Use Case', () => {
  let database: MockProxy<MrpDatabase>
  let scope: DeepMockProxy<MrpDatabaseRepositories>
  let useCase: UpdateSalePackagingUseCase
  let salePackagings: SalePackaging[]

  beforeEach(() => {
    database = mock<MrpDatabase>()
    scope = mockDeep<MrpDatabaseRepositories>()
    database.run.mockImplementation(async (operation) => operation(scope))
    salePackagings = [unit, pack, brandedUnit, otherBrandCase]
    scope.productsRepository.findById.mockImplementation(
      async (_establishment: string, productId: string) =>
        [singleProduct, byBrandProduct].find((product) => product.id === productId),
    )
    scope.brandsRepository.findManyByProductId.mockResolvedValue([brand, otherBrand])
    scope.salePackagingsRepository.findById.mockImplementation(
      async (_establishment, productId, salePackagingId) =>
        salePackagings.find(
          (item) => item.productId === productId && item.id === salePackagingId,
        ),
    )
    scope.salePackagingsRepository.findManyByProductId.mockImplementation(
      async (_establishment, productId) =>
        salePackagings.filter((item) => item.productId === productId),
    )
    scope.salePackagingsRepository.findManyByProductAndBrand.mockImplementation(
      async (_establishment, productId, brandId) =>
        salePackagings.filter(
          (item) => item.productId === productId && item.brandId === brandId,
        ),
    )
    scope.salePackagingsRepository.replace.mockImplementation(
      async (_establishment, _productId, salePackagingId, changes) => {
        salePackagings = salePackagings.map((item) =>
          item.id === salePackagingId ? { ...item, ...changes } : item,
        )
        return salePackagings.find((item) => item.id === salePackagingId) as SalePackaging
      },
    )
    scope.productSalesConfigurationSourcesRepository.findManyByProductIds.mockImplementation(
      async (_establishment, [productId]) => [
        ProductSalesConfigurationSourceFaker.fake({
          product: productId === singleProduct.id ? singleProduct : byBrandProduct,
          salePackagings: salePackagings.filter((item) => item.productId === productId),
          brands: [brand, otherBrand],
        }),
      ],
    )
    useCase = new UpdateSalePackagingUseCase(database)
  })

  it('edits the name, quantity, price and status and returns the new pricing', async () => {
    const result = await useCase.execute({
      actor,
      productId: singleProduct.id,
      salePackagingId: pack.id,
      input: { name: '  Fardo  ', quantity: 12, price: 40, isActive: true },
    })

    expect(scope.salePackagingsRepository.findById).toHaveBeenCalledWith(
      establishmentId,
      singleProduct.id,
      pack.id,
    )
    expect(scope.salePackagingsRepository.replace).toHaveBeenCalledExactlyOnceWith(
      establishmentId,
      singleProduct.id,
      pack.id,
      { name: 'Fardo', quantity: 12, price: 40, isActive: true },
    )
    expect(result).toMatchObject({
      mode: 'resale-single',
      salePackagingLists: [
        {
          salePackagings: [
            { id: unit.id },
            { id: pack.id, name: 'Fardo', quantity: 12, price: 40, isActive: true },
          ],
        },
      ],
    })
  })

  it('deactivates the only active packaging without touching other fields', async () => {
    await useCase.execute({
      actor,
      productId: singleProduct.id,
      salePackagingId: unit.id,
      input: { isActive: false },
    })

    expect(scope.salePackagingsRepository.replace).toHaveBeenCalledExactlyOnceWith(
      establishmentId,
      singleProduct.id,
      unit.id,
      { isActive: false },
    )
    expect(
      scope.salePackagingsRepository.findManyByProductAndBrand,
    ).toHaveBeenCalledTimes(1)
    expect(scope.eventsRepository.add).toHaveBeenCalledExactlyOnceWith(
      expect.any(ProductSalesConfigurationChangedEvent),
    )
    const [[event]] = scope.eventsRepository.add.mock.calls
    expect((event as ProductSalesConfigurationChangedEvent).payload).toMatchObject({
      establishmentId,
      productId: singleProduct.id,
      state: 'available',
    })
    expect(
      (event as ProductSalesConfigurationChangedEvent).payload.configuration
        ?.salePackagings,
    ).toEqual([
      expect.objectContaining({ salePackagingId: unit.id, isActive: false }),
      expect.objectContaining({ salePackagingId: pack.id, isActive: false }),
    ])
    expect(
      scope.productSalesConfigurationSourcesRepository.findManyByProductIds,
    ).toHaveBeenCalledExactlyOnceWith(establishmentId, [singleProduct.id])
  })

  it('checks the name only against the list of the packaging', async () => {
    await useCase.execute({
      actor,
      productId: byBrandProduct.id,
      salePackagingId: brandedUnit.id,
      input: { name: otherBrandCase.name },
    })

    expect(scope.salePackagingsRepository.findManyByProductAndBrand).toHaveBeenCalledWith(
      establishmentId,
      byBrandProduct.id,
      brand.id,
    )
    expect(scope.salePackagingsRepository.replace).toHaveBeenCalledWith(
      establishmentId,
      byBrandProduct.id,
      brandedUnit.id,
      { name: otherBrandCase.name },
    )
  })

  it('accepts a new case of its own name', async () => {
    await useCase.execute({
      actor,
      productId: singleProduct.id,
      salePackagingId: pack.id,
      input: { name: 'PACK COM 6' },
    })

    expect(scope.salePackagingsRepository.replace).toHaveBeenCalledTimes(1)
  })

  it.each(['unidade', ' UNIDADE ', 'Unidade'])(
    'rejects a rename to the existing name %j',
    async (name) => {
      const rejection = expect(
        useCase.execute({
          actor,
          productId: singleProduct.id,
          salePackagingId: pack.id,
          input: { name },
        }),
      ).rejects

      await rejection.toBeInstanceOf(ConflictError)
      await rejection.toThrow('Já existe uma embalagem com este nome neste produto.')
      expect(scope.salePackagingsRepository.replace).not.toHaveBeenCalled()
      expect(scope.eventsRepository.add).not.toHaveBeenCalled()
    },
  )

  it('compares the new name with stored names ignoring case and spaces', async () => {
    salePackagings = [{ ...unit, name: ' UniDade ' }, pack]

    await expect(
      useCase.execute({
        actor,
        productId: singleProduct.id,
        salePackagingId: pack.id,
        input: { name: 'unidade' },
      }),
    ).rejects.toBeInstanceOf(ConflictError)
  })

  it.each<[string, UpdateSalePackagingInput, string]>([
    ['a blank name', { name: '  ' }, 'O nome da embalagem deve possuir'],
    ['quantity zero', { quantity: 0 }, 'quantidade maior que zero'],
    ['four quantity decimals', { quantity: 1.2345 }, 'quantidade maior que zero'],
    ['a negative price', { price: -1 }, 'O preço deve ser não negativo'],
    ['three price decimals', { price: 1.234 }, 'O preço deve ser não negativo'],
  ])('rejects %s without writing', async (_name, input, message) => {
    const rejection = expect(
      useCase.execute({
        actor,
        productId: singleProduct.id,
        salePackagingId: pack.id,
        input,
      }),
    ).rejects

    await rejection.toBeInstanceOf(BadRequestError)
    await rejection.toThrow(message)
    expect(scope.salePackagingsRepository.replace).not.toHaveBeenCalled()
    expect(scope.eventsRepository.add).not.toHaveBeenCalled()
  })

  it('accepts price zero', async () => {
    await useCase.execute({
      actor,
      productId: singleProduct.id,
      salePackagingId: pack.id,
      input: { price: 0 },
    })

    expect(scope.salePackagingsRepository.replace).toHaveBeenCalledWith(
      establishmentId,
      singleProduct.id,
      pack.id,
      { price: 0 },
    )
  })

  it.each([
    ['another establishment', { establishmentId: 'foreign-establishment' }],
    ['another product', { productId: 'other-product' }],
  ])('hides a packaging of %s', async (_name, overrides) => {
    scope.salePackagingsRepository.findById.mockResolvedValue({ ...pack, ...overrides })

    const rejection = expect(
      useCase.execute({
        actor,
        productId: singleProduct.id,
        salePackagingId: pack.id,
        input: { price: 30 },
      }),
    ).rejects

    await rejection.toBeInstanceOf(NotFoundError)
    await rejection.toThrow('Embalagem de venda não encontrada.')
    expect(scope.salePackagingsRepository.replace).not.toHaveBeenCalled()
  })

  it('rejects an unknown packaging', async () => {
    await expect(
      useCase.execute({
        actor,
        productId: singleProduct.id,
        salePackagingId: 'missing',
        input: { price: 30 },
      }),
    ).rejects.toThrow('Embalagem de venda não encontrada.')

    expect(scope.salePackagingsRepository.replace).not.toHaveBeenCalled()
  })

  it.each([
    ['an unknown product', undefined, NotFoundError, 'Produto não encontrado.'],
    [
      'a product of another establishment',
      { ...singleProduct, establishmentId: 'foreign-establishment' },
      NotFoundError,
      'Produto não encontrado.',
    ],
    [
      'a product without the Resale category',
      { ...singleProduct, categories: [ProductCategory.Ingredient] },
      BadRequestError,
      'O produto não é uma revenda.',
    ],
  ])('rejects %s', async (_name, product, error, message) => {
    scope.productsRepository.findById.mockResolvedValue(product)

    const rejection = expect(
      useCase.execute({
        actor,
        productId: singleProduct.id,
        salePackagingId: pack.id,
        input: { price: 30 },
      }),
    ).rejects

    await rejection.toBeInstanceOf(error)
    await rejection.toThrow(message)
    expect(scope.salePackagingsRepository.replace).not.toHaveBeenCalled()
  })

  it('limits editing to Managers', async () => {
    const rejection = expect(
      useCase.execute({
        actor: { ...actor, profile: UserProfile.Operator },
        productId: singleProduct.id,
        salePackagingId: pack.id,
        input: { isActive: true },
      }),
    ).rejects

    await rejection.toBeInstanceOf(AuthorizationError)
    await rejection.toThrow('Somente gestores podem editar embalagens de venda.')
    expect(database.run).not.toHaveBeenCalled()
  })
})
