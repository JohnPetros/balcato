import { beforeEach, describe, expect, it } from 'vitest'
import { mock, mockDeep, type DeepMockProxy, type MockProxy } from 'vitest-mock-extended'

import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import {
  AccompanimentTypeFaker,
  BrandFaker,
  ProductAccompanimentFaker,
  ProductFaker,
  ProductSizeFaker,
  SalePackagingFaker,
} from '#mrp/domain/entities/fakers/index.ts'
import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'
import { ProductSalesConfigurationChangedEvent } from '#mrp/domain/events/product-sales-configuration-changed-event.ts'
import { ProductSalesConfigurationSourceFaker } from '#mrp/domain/structures/fakers/index.ts'
import {
  ProductCategory,
  ProductStatus,
  ProductStockControl,
  type SalePackagingInput,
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
import { RegisterSalePackagingUseCase } from '#mrp/use-cases/register-sale-packaging-use-case.ts'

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
const brand = BrandFaker.fake({
  id: 'brand-1',
  productId: byBrandProduct.id,
  isPrimary: true,
})
const otherBrand = BrandFaker.fake({
  id: 'brand-2',
  productId: byBrandProduct.id,
  isPrimary: false,
})
const validInput: SalePackagingInput = { name: 'Pack com 6', quantity: 6, price: 21 }

describe('Register Sale Packaging Use Case', () => {
  let database: MockProxy<MrpDatabase>
  let scope: DeepMockProxy<MrpDatabaseRepositories>
  let useCase: RegisterSalePackagingUseCase
  let salePackagings: SalePackaging[]

  beforeEach(() => {
    database = mock<MrpDatabase>()
    scope = mockDeep<MrpDatabaseRepositories>()
    database.run.mockImplementation(async (operation) => operation(scope))
    salePackagings = []
    const findProduct = async (_establishment: string, productId: string) =>
      [singleProduct, byBrandProduct].find((product) => product.id === productId)
    scope.productsRepository.findByIdForUpdate.mockImplementation(findProduct)
    scope.brandsRepository.findById.mockImplementation(async (_productId, brandId) =>
      [brand, otherBrand].find((candidate) => candidate.id === brandId),
    )
    scope.brandsRepository.findManyByProductId.mockResolvedValue([brand, otherBrand])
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
    scope.salePackagingsRepository.add.mockImplementation(async (input) => {
      const salePackaging = SalePackagingFaker.fake({
        id: 'new-sale-packaging',
        ...input,
      })
      salePackagings.push(salePackaging)
      return salePackaging
    })
    scope.productSalesConfigurationSourcesRepository.findManyByProductIds.mockImplementation(
      async (_establishment, [productId]) => [
        ProductSalesConfigurationSourceFaker.fake({
          product: productId === singleProduct.id ? singleProduct : byBrandProduct,
          salePackagings: salePackagings.filter((item) => item.productId === productId),
          brands: [brand, otherBrand],
        }),
      ],
    )
    useCase = new RegisterSalePackagingUseCase(database)
  })

  it('adds an active packaging first in an empty Single-stock list', async () => {
    const result = await useCase.execute({
      actor,
      productId: singleProduct.id,
      input: { name: '  Pack com 6  ', quantity: 6, price: 21 },
    })

    expect(scope.productsRepository.findByIdForUpdate).toHaveBeenCalledWith(
      establishmentId,
      singleProduct.id,
    )
    expect(scope.salePackagingsRepository.add).toHaveBeenCalledExactlyOnceWith({
      establishmentId,
      productId: singleProduct.id,
      name: 'Pack com 6',
      quantity: 6,
      price: 21,
      isActive: true,
      position: 0,
    })
    expect(scope.salePackagingsRepository.add.mock.calls[0]?.[0]).not.toHaveProperty(
      'brandId',
    )
    expect(result).toMatchObject({
      mode: 'resale-single',
      salePackagingLists: [
        { isPrimaryBrand: false, salePackagings: [{ id: 'new-sale-packaging' }] },
      ],
    })
    expect(scope.brandsRepository.findById).not.toHaveBeenCalled()
  })

  it.each([
    [0, 1],
    [4, 5],
  ])('adds the packaging after position %s', async (maxPosition, position) => {
    scope.salePackagingsRepository.findMaxPosition.mockResolvedValue(maxPosition)

    await useCase.execute({ actor, productId: singleProduct.id, input: validInput })

    expect(scope.salePackagingsRepository.findMaxPosition).toHaveBeenCalledWith(
      establishmentId,
      singleProduct.id,
      undefined,
    )
    expect(scope.salePackagingsRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ position }),
    )
  })

  it('adds a By-brand packaging to the list of its brand', async () => {
    const result = await useCase.execute({
      actor,
      productId: byBrandProduct.id,
      brandId: brand.id,
      input: validInput,
    })

    expect(scope.brandsRepository.findById).toHaveBeenCalledWith(
      byBrandProduct.id,
      brand.id,
    )
    expect(scope.salePackagingsRepository.findManyByProductAndBrand).toHaveBeenCalledWith(
      establishmentId,
      byBrandProduct.id,
      brand.id,
    )
    expect(scope.salePackagingsRepository.findMaxPosition).toHaveBeenCalledWith(
      establishmentId,
      byBrandProduct.id,
      brand.id,
    )
    expect(scope.salePackagingsRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ brandId: brand.id, isActive: true }),
    )
    expect(result).toMatchObject({
      mode: 'resale-by-brand',
      salePackagingLists: [
        { brand, salePackagings: [{ id: 'new-sale-packaging' }] },
        { brand: otherBrand, salePackagings: [] },
      ],
    })
  })

  it.each([
    ['pack com 6', 'Pack com 6'],
    [' PACK COM 6 ', 'Pack com 6'],
    ['Pack com 6', '  pack COM 6  '],
  ])('rejects the name %j when the list already has %j', async (name, existingName) => {
    salePackagings = [
      SalePackagingFaker.fake({
        establishmentId,
        productId: singleProduct.id,
        name: existingName,
      }),
    ]

    const rejection = expect(
      useCase.execute({
        actor,
        productId: singleProduct.id,
        input: { ...validInput, name },
      }),
    ).rejects

    await rejection.toBeInstanceOf(ConflictError)
    await rejection.toThrow('Já existe uma embalagem com este nome neste produto.')
    expect(scope.salePackagingsRepository.add).not.toHaveBeenCalled()
    expect(scope.eventsRepository.add).not.toHaveBeenCalled()
  })

  it('accepts a name used only in the list of another brand or with other text', async () => {
    salePackagings = [
      SalePackagingFaker.fake({
        establishmentId,
        productId: byBrandProduct.id,
        brandId: otherBrand.id,
        name: validInput.name,
      }),
      SalePackagingFaker.fake({
        establishmentId,
        productId: byBrandProduct.id,
        brandId: brand.id,
        name: 'Unidade',
      }),
    ]

    await useCase.execute({
      actor,
      productId: byBrandProduct.id,
      brandId: brand.id,
      input: validInput,
    })

    expect(scope.salePackagingsRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ brandId: brand.id, name: validInput.name }),
    )
  })

  it.each([
    ['an empty name', { name: '' }, 'O nome da embalagem deve possuir'],
    ['a blank name', { name: '   ' }, 'O nome da embalagem deve possuir'],
    ['a name over 120 characters', { name: 'a'.repeat(121) }, 'O nome da embalagem'],
    ['quantity zero', { quantity: 0 }, 'quantidade maior que zero'],
    ['a negative quantity', { quantity: -1 }, 'quantidade maior que zero'],
    ['four quantity decimals', { quantity: 1.2345 }, 'quantidade maior que zero'],
    ['an infinite quantity', { quantity: Number.POSITIVE_INFINITY }, 'quantidade'],
    ['the numeric(18,3) limit', { quantity: 1_000_000_000_000_000 }, 'quantidade'],
    ['a negative price', { price: -0.01 }, 'O preço deve ser não negativo'],
    ['three price decimals', { price: 1.234 }, 'O preço deve ser não negativo'],
    ['a floating-point artifact', { price: 0.30000000000000004 }, 'O preço deve'],
    ['a price that is not a number', { price: Number.NaN }, 'O preço deve'],
    ['an infinite price', { price: Number.POSITIVE_INFINITY }, 'O preço deve'],
    ['the numeric(18,2) limit', { price: 10_000_000_000_000_000 }, 'O preço deve'],
  ])('rejects %s without starting a transaction', async (_name, overrides, message) => {
    const rejection = expect(
      useCase.execute({
        actor,
        productId: singleProduct.id,
        input: { ...validInput, ...overrides },
      }),
    ).rejects

    await rejection.toBeInstanceOf(BadRequestError)
    await rejection.toThrow(message)
    expect(database.run).not.toHaveBeenCalled()
  })

  it.each([
    ['a name of 120 characters', { name: 'a'.repeat(120) }],
    ['a padded name of 120 characters', { name: `  ${'a'.repeat(120)}  ` }],
    ['the smallest quantity', { quantity: 0.001 }],
    ['price zero', { price: 0 }],
    ['a price with two decimals', { price: 1_234_567.89 }],
  ])('accepts %s', async (_name, overrides) => {
    await useCase.execute({
      actor,
      productId: singleProduct.id,
      input: { ...validInput, ...overrides },
    })

    expect(scope.salePackagingsRepository.add).toHaveBeenCalledTimes(1)
  })

  it.each([
    [
      'a By-brand product without a brand',
      byBrandProduct.id,
      undefined,
      BadRequestError,
      'Informe a marca da embalagem de venda.',
    ],
    [
      'a Single-stock product with a brand',
      singleProduct.id,
      brand.id,
      BadRequestError,
      'O produto de estoque único não possui marcas.',
    ],
    [
      'an unknown brand',
      byBrandProduct.id,
      'missing-brand',
      NotFoundError,
      'Marca não encontrada.',
    ],
    [
      'an unknown product',
      'missing-product',
      undefined,
      NotFoundError,
      'Produto não encontrado.',
    ],
  ])('rejects %s', async (_name, productId, brandId, error, message) => {
    const rejection = expect(
      useCase.execute({ actor, productId, brandId, input: validInput }),
    ).rejects

    await rejection.toBeInstanceOf(error)
    await rejection.toThrow(message)
    expect(scope.salePackagingsRepository.add).not.toHaveBeenCalled()
    expect(scope.eventsRepository.add).not.toHaveBeenCalled()
  })

  it('rejects a brand of another product as not found', async () => {
    scope.brandsRepository.findById.mockResolvedValue({
      ...brand,
      productId: 'other-product',
    })

    await expect(
      useCase.execute({
        actor,
        productId: byBrandProduct.id,
        brandId: brand.id,
        input: validInput,
      }),
    ).rejects.toThrow('Marca não encontrada.')

    expect(scope.salePackagingsRepository.add).not.toHaveBeenCalled()
  })

  it('hides a product of another establishment', async () => {
    scope.productsRepository.findByIdForUpdate.mockResolvedValue({
      ...singleProduct,
      establishmentId: 'foreign-establishment',
    })

    const rejection = expect(
      useCase.execute({ actor, productId: singleProduct.id, input: validInput }),
    ).rejects

    await rejection.toBeInstanceOf(NotFoundError)
    await rejection.toThrow('Produto não encontrado.')
    expect(scope.salePackagingsRepository.add).not.toHaveBeenCalled()
  })

  it('rejects a product without the Resale category', async () => {
    scope.productsRepository.findByIdForUpdate.mockResolvedValue({
      ...singleProduct,
      categories: [ProductCategory.Ingredient],
    })

    const rejection = expect(
      useCase.execute({ actor, productId: singleProduct.id, input: validInput }),
    ).rejects

    await rejection.toBeInstanceOf(BadRequestError)
    await rejection.toThrow('O produto não é uma revenda.')
    expect(scope.salePackagingsRepository.add).not.toHaveBeenCalled()
  })

  it('limits adding to Managers', async () => {
    const rejection = expect(
      useCase.execute({
        actor: { ...actor, profile: UserProfile.Operator },
        productId: singleProduct.id,
        input: validInput,
      }),
    ).rejects

    await rejection.toBeInstanceOf(AuthorizationError)
    await rejection.toThrow('Somente gestores podem adicionar embalagens de venda.')
    expect(database.run).not.toHaveBeenCalled()
  })

  it('publishes the sales configuration with the new packaging once', async () => {
    await useCase.execute({ actor, productId: singleProduct.id, input: validInput })

    expect(
      scope.productSalesConfigurationSourcesRepository.findManyByProductIds,
    ).toHaveBeenCalledExactlyOnceWith(establishmentId, [singleProduct.id])
    expect(scope.eventsRepository.add).toHaveBeenCalledExactlyOnceWith(
      new ProductSalesConfigurationChangedEvent({
        establishmentId,
        productId: singleProduct.id,
        state: 'available',
        configuration: {
          establishmentId,
          productId: singleProduct.id,
          name: singleProduct.name,
          categories: [ProductCategory.Resale],
          status: singleProduct.status,
          stockControl: ProductStockControl.Single,
          sizes: [],
          salePackagings: [
            {
              salePackagingId: 'new-sale-packaging',
              name: 'Pack com 6',
              quantity: 6,
              price: 21,
              isActive: true,
            },
          ],
          updatedAt: new Date(
            Math.max(
              singleProduct.updatedAt.getTime(),
              (salePackagings[0] as SalePackaging).updatedAt.getTime(),
            ),
          ),
        },
      }),
    )
  })

  it('ignores brand updates for a Single-stock product but counts them for a By-brand product', async () => {
    const brandUpdatedAt = new Date('2030-01-01T00:00:00.000Z')
    const updatedBrand = { ...brand, updatedAt: brandUpdatedAt }
    const published = (productId: string) =>
      scope.eventsRepository.add.mock.calls
        .map(([event]) => event as ProductSalesConfigurationChangedEvent)
        .find((event) => event.payload.productId === productId)?.payload.configuration
        ?.updatedAt
    scope.productSalesConfigurationSourcesRepository.findManyByProductIds.mockImplementation(
      async (_establishment, [productId]) => [
        ProductSalesConfigurationSourceFaker.fake({
          product: productId === singleProduct.id ? singleProduct : byBrandProduct,
          brands: [{ ...updatedBrand, productId: productId as string }],
        }),
      ],
    )

    await useCase.execute({ actor, productId: singleProduct.id, input: validInput })
    await useCase.execute({
      actor,
      productId: byBrandProduct.id,
      brandId: brand.id,
      input: validInput,
    })

    expect(published(singleProduct.id)).toEqual(singleProduct.updatedAt)
    expect(published(byBrandProduct.id)).toEqual(brandUpdatedAt)
  })

  it('filters foreign child rows and maps brand names into the published configuration', async () => {
    const ownerUpdatedAt = new Date('2026-01-01T00:00:00.000Z')
    const sizeUpdatedAt = new Date('2026-01-02T00:00:00.000Z')
    const linkUpdatedAt = new Date('2026-01-03T00:00:00.000Z')
    const typeUpdatedAt = new Date('2026-01-04T00:00:00.000Z')
    const accompanimentUpdatedAt = new Date('2026-01-05T00:00:00.000Z')
    const salePackagingUpdatedAt = new Date('2026-01-06T00:00:00.000Z')
    const brandUpdatedAt = new Date('2026-01-07T00:00:00.000Z')
    const owner = { ...byBrandProduct, updatedAt: ownerUpdatedAt }
    const accompaniment = ProductFaker.fake({
      id: 'accompaniment-1',
      establishmentId,
      name: 'Granola',
      categories: [ProductCategory.Accompaniment],
      status: ProductStatus.Active,
      updatedAt: accompanimentUpdatedAt,
    })
    const type = AccompanimentTypeFaker.fake({
      id: 'type-1',
      establishmentId,
      name: 'Cobertura',
      updatedAt: typeUpdatedAt,
    })
    const validSize = ProductSizeFaker.fake({
      id: 'size-1',
      establishmentId,
      productId: owner.id,
      name: 'Médio',
      price: 12,
      updatedAt: sizeUpdatedAt,
    })
    const validLink = ProductAccompanimentFaker.fake({
      id: 'link-1',
      establishmentId,
      productId: owner.id,
      accompanimentProductId: accompaniment.id,
      accompanimentTypeId: type.id,
      accompanimentPrice: 0,
      updatedAt: linkUpdatedAt,
    })
    const mappedBrand = { ...brand, name: 'Mãe Terra', updatedAt: brandUpdatedAt }
    scope.productSalesConfigurationSourcesRepository.findManyByProductIds.mockResolvedValue(
      [
        ProductSalesConfigurationSourceFaker.fake({
          product: owner,
          sizes: [
            validSize,
            ProductSizeFaker.fake({
              id: 'size-foreign-establishment',
              establishmentId: 'establishment-2',
              productId: owner.id,
              updatedAt: new Date('2025-12-01T00:00:00.000Z'),
            }),
            ProductSizeFaker.fake({
              id: 'size-other-product',
              establishmentId,
              productId: 'other-product',
              updatedAt: new Date('2025-12-02T00:00:00.000Z'),
            }),
          ],
          links: [
            validLink,
            ProductAccompanimentFaker.fake({
              id: 'link-foreign-establishment',
              establishmentId: 'establishment-2',
              productId: owner.id,
              accompanimentProductId: accompaniment.id,
              accompanimentTypeId: type.id,
              updatedAt: new Date('2025-12-03T00:00:00.000Z'),
            }),
            ProductAccompanimentFaker.fake({
              id: 'link-other-product',
              establishmentId,
              productId: 'other-product',
              accompanimentProductId: accompaniment.id,
              accompanimentTypeId: type.id,
              updatedAt: new Date('2025-12-04T00:00:00.000Z'),
            }),
          ],
          salePackagings: [
            SalePackagingFaker.fake({
              id: 'branded',
              establishmentId,
              productId: owner.id,
              brandId: mappedBrand.id,
              name: 'Caixa',
              quantity: 12,
              price: 18,
              updatedAt: salePackagingUpdatedAt,
            }),
            SalePackagingFaker.fake({
              id: 'unknown-brand',
              establishmentId,
              productId: owner.id,
              brandId: 'brand-unknown',
              price: 19,
              isActive: false,
            }),
            SalePackagingFaker.fake({
              id: 'unbranded',
              establishmentId,
              productId: owner.id,
              brandId: undefined,
              price: 20,
            }),
            SalePackagingFaker.fake({
              id: 'foreign-establishment',
              establishmentId: 'establishment-2',
              productId: owner.id,
              updatedAt: new Date('2025-12-05T00:00:00.000Z'),
            }),
            SalePackagingFaker.fake({
              id: 'other-product',
              establishmentId,
              productId: 'other-product',
              updatedAt: new Date('2025-12-06T00:00:00.000Z'),
            }),
          ],
          brands: [mappedBrand],
          accompanimentProducts: [accompaniment],
          accompanimentTypes: [type],
        }),
      ],
    )

    await useCase.execute({
      actor,
      productId: owner.id,
      brandId: brand.id,
      input: validInput,
    })

    const [[event]] = scope.eventsRepository.add.mock.calls
    const { configuration } = (event as ProductSalesConfigurationChangedEvent).payload
    expect(configuration?.sizes).toEqual([
      {
        sizeId: validSize.id,
        name: validSize.name,
        price: validSize.price,
        isActive: validSize.isActive,
        accompaniments: [
          {
            accompanimentId: validLink.id,
            productId: accompaniment.id,
            name: accompaniment.name,
            type: type.name,
            basePrice: 0,
            isActive: true,
          },
        ],
      },
    ])
    expect(configuration?.salePackagings).toStrictEqual([
      {
        salePackagingId: 'branded',
        brandId: mappedBrand.id,
        brandName: 'Mãe Terra',
        name: 'Caixa',
        quantity: 12,
        price: 18,
        isActive: true,
      },
      {
        salePackagingId: 'unknown-brand',
        brandId: 'brand-unknown',
        name: 'Unidade',
        quantity: 1,
        price: 19,
        isActive: false,
      },
      {
        salePackagingId: 'unbranded',
        name: 'Unidade',
        quantity: 1,
        price: 20,
        isActive: true,
      },
    ])
    expect(configuration).not.toHaveProperty('resaleConfigurations')
    expect(configuration?.updatedAt).toEqual(brandUpdatedAt)
  })
})
