import { beforeEach, describe, expect, it } from 'vitest'
import { mock, mockDeep, type DeepMockProxy, type MockProxy } from 'vitest-mock-extended'

import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import {
  AccompanimentTypeFaker,
  BrandFaker,
  GlobalAccompanimentFaker,
  ProductAccompanimentFaker,
  ProductFaker,
  ProductSizeFaker,
  SalePackagingFaker,
} from '#mrp/domain/entities/fakers/index.ts'
import { ProductSalesConfigurationChangedEvent } from '#mrp/domain/events/product-sales-configuration-changed-event.ts'
import { ProductSalesConfigurationSourceFaker } from '#mrp/domain/structures/fakers/index.ts'
import type { ProductUpdate } from '#mrp/domain/structures/product-update.ts'
import {
  ProductCategory,
  ProductStatus,
  ProductStockControl,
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
import { LinkProductAccompanimentUseCase } from '#mrp/use-cases/link-product-accompaniment-use-case.ts'

const establishmentId = 'establishment-1'
const owner = ProductFaker.fake({
  id: 'portion-1',
  establishmentId,
  categories: [ProductCategory.Portion],
})
const target = ProductFaker.fake({
  id: 'accompaniment-1',
  establishmentId,
  categories: [ProductCategory.Accompaniment],
  currentUnitCost: undefined,
  accompanimentPrice: 3.5,
})
const type = AccompanimentTypeFaker.fake({
  id: 'type-1',
  establishmentId,
  name: 'Sauces',
})
const link = ProductAccompanimentFaker.fake({
  id: 'link-1',
  establishmentId,
  productId: owner.id,
  accompanimentProductId: target.id,
  accompanimentTypeId: type.id,
  quantityPerPortion: 1.25,
  accompanimentPrice: 3.5,
})

describe('Link Product Accompaniment Use Case', () => {
  let database: MockProxy<MrpDatabase>
  let scope: DeepMockProxy<MrpDatabaseRepositories>
  let useCase: LinkProductAccompanimentUseCase
  let currentTarget: typeof target
  let sourceProducts: (typeof owner)[]

  beforeEach(() => {
    database = mock<MrpDatabase>()
    scope = mockDeep<MrpDatabaseRepositories>()
    currentTarget = target
    sourceProducts = [owner]
    database.run.mockImplementation(async (operation) => operation(scope))
    scope.productsRepository.findById.mockImplementation(async (_, id) =>
      id === owner.id ? owner : currentTarget,
    )
    scope.productsRepository.replace.mockImplementation(async (...args: unknown[]) => {
      const changes = args.at(-1) as ProductUpdate
      currentTarget = {
        ...currentTarget,
        accompanimentPrice: changes.accompanimentPrice,
      }
      return currentTarget
    })
    scope.accompanimentTypesRepository.findById.mockResolvedValue(type)
    scope.productAccompanimentsRepository.findByProductAndAccompaniment.mockResolvedValue(
      undefined,
    )
    scope.productAccompanimentsRepository.add.mockImplementation(async (input) => ({
      ...link,
      ...input,
    }))
    scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
      [],
    )
    scope.productAccompanimentsRepository.countByAccompanimentProductId.mockResolvedValue(
      1,
    )
    scope.globalAccompanimentsRepository.findByAccompanimentProductId.mockResolvedValue(
      undefined,
    )
    scope.productSalesConfigurationSourcesRepository.findManyByProductIds.mockImplementation(
      async (_, productIds) =>
        productIds.flatMap((productId) => {
          const product = sourceProducts.find((candidate) => candidate.id === productId)
          return product ? [ProductSalesConfigurationSourceFaker.fake({ product })] : []
        }),
    )
    useCase = new LinkProductAccompanimentUseCase(database)
  })

  it('inserts one tenant-qualified link and returns its current projection', async () => {
    await expect(
      useCase.execute({
        actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
        productId: owner.id,
        input: {
          accompanimentProductId: target.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 1.25,
        },
      }),
    ).resolves.toMatchObject({
      id: link.id,
      accompanimentProductId: target.id,
      quantityPerPortion: 1.25,
      salePrice: 3.5,
    })
    // The default only prefills: the link carries its own price.
    expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledWith({
      establishmentId,
      productId: owner.id,
      accompanimentProductId: target.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 1.25,
      accompanimentPrice: 3.5,
    })
    expect(scope.productsRepository.replace).not.toHaveBeenCalled()
  })

  it('gives the link the entered price without changing the existing default', async () => {
    const result = await useCase.execute({
      actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
      productId: owner.id,
      input: {
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1.25,
        accompanimentPrice: 7.25,
      },
    })

    expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ accompanimentPrice: 7.25 }),
    )
    expect(scope.productsRepository.replace).not.toHaveBeenCalled()
    expect(result.salePrice).toBe(7.25)
    expect(scope.eventsRepository.add.mock.calls.map(([event]) => event.payload)).toEqual(
      [expect.objectContaining({ productId: owner.id })],
    )
  })

  it('writes the default price with the first link while it is unset', async () => {
    currentTarget = { ...target, accompanimentPrice: undefined }

    const result = await useCase.execute({
      actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
      productId: owner.id,
      input: {
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1.25,
        accompanimentPrice: 2.5,
      },
    })

    expect(scope.productsRepository.replace).toHaveBeenCalledExactlyOnceWith(
      establishmentId,
      target.id,
      { accompanimentPrice: 2.5 },
    )
    expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ accompanimentPrice: 2.5 }),
    )
    expect(result.salePrice).toBe(2.5)
  })

  it('rejects missing, foreign, or non-Portion owners before writing', async () => {
    const request = {
      actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
      productId: owner.id,
      input: {
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1,
      },
    }
    const invalidOwners = [
      { product: undefined, error: NotFoundError },
      {
        product: { ...owner, establishmentId: 'another-establishment' },
        error: NotFoundError,
      },
      {
        product: { ...owner, categories: [ProductCategory.Ingredient] },
        error: BadRequestError,
      },
    ] as const

    for (const { product, error } of invalidOwners) {
      scope.productsRepository.findById.mockClear()
      scope.productsRepository.findById.mockResolvedValue(product)

      await expect(useCase.execute(request)).rejects.toBeInstanceOf(error)
      expect(scope.productsRepository.findById).toHaveBeenCalledTimes(1)
      expect(scope.productsRepository.findById).toHaveBeenCalledWith(
        establishmentId,
        owner.id,
      )
      expect(scope.productsRepository.replace).not.toHaveBeenCalled()
      expect(
        scope.productAccompanimentsRepository.findByProductAndAccompaniment,
      ).not.toHaveBeenCalled()
      expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()
      expect(scope.eventsRepository.add).not.toHaveBeenCalled()
    }
  })

  it("publishes the link's own price and filters legacy accompaniment sales configuration", async () => {
    const portion = { ...owner, stockControl: ProductStockControl.ByBrand }
    const pricedTarget = { ...target, currentUnitCost: 1.2 }
    const legacyTarget = ProductFaker.fake({
      id: 'legacy-accompaniment',
      establishmentId,
      name: 'Legacy sauce',
      categories: [ProductCategory.Accompaniment],
    })
    const inactiveTarget = ProductFaker.fake({
      id: 'inactive-accompaniment',
      establishmentId,
      name: 'Inactive sauce',
      categories: [ProductCategory.Accompaniment],
      status: ProductStatus.Inactive,
    })
    const legacyLink = ProductAccompanimentFaker.fake({
      id: 'legacy-link',
      establishmentId,
      productId: owner.id,
      accompanimentProductId: legacyTarget.id,
      accompanimentTypeId: type.id,
    })
    const inactiveLink = ProductAccompanimentFaker.fake({
      id: 'inactive-link',
      establishmentId,
      productId: owner.id,
      accompanimentProductId: inactiveTarget.id,
      accompanimentTypeId: type.id,
      accompanimentPrice: 6,
    })
    const unrelatedLink = ProductAccompanimentFaker.fake({
      id: 'unrelated-link',
      establishmentId,
      productId: 'another-portion',
      accompanimentProductId: legacyTarget.id,
      accompanimentTypeId: type.id,
    })
    const foreignLink = ProductAccompanimentFaker.fake({
      id: 'foreign-link',
      establishmentId: 'another-establishment',
      productId: owner.id,
      accompanimentProductId: legacyTarget.id,
      accompanimentTypeId: type.id,
    })
    const size = ProductSizeFaker.fake({
      id: 'size-1',
      establishmentId,
      productId: owner.id,
      name: 'Regular',
      price: 15,
    })
    const foreignSize = ProductSizeFaker.fake({
      id: 'foreign-size',
      establishmentId: 'another-establishment',
      productId: owner.id,
    })
    const unrelatedSize = ProductSizeFaker.fake({
      id: 'unrelated-size',
      establishmentId,
      productId: 'another-portion',
    })
    const brand = BrandFaker.fake({
      id: 'portion-brand',
      productId: owner.id,
      name: 'House brand',
    })
    const unrelatedBrand = BrandFaker.fake({
      id: 'unrelated-brand',
      productId: 'another-portion',
    })
    const brandedPackaging = SalePackagingFaker.fake({
      id: 'branded-packaging',
      establishmentId,
      productId: owner.id,
      brandId: brand.id,
      price: 18,
    })
    const missingBrandPackaging = SalePackagingFaker.fake({
      id: 'missing-brand-packaging',
      establishmentId,
      productId: owner.id,
      brandId: 'missing-brand',
      price: 19,
      isActive: false,
    })
    const unbrandedPackaging = SalePackagingFaker.fake({
      id: 'unbranded-packaging',
      establishmentId,
      productId: owner.id,
      price: 20,
    })
    const foreignPackaging = SalePackagingFaker.fake({
      id: 'foreign-packaging',
      establishmentId: 'another-establishment',
      productId: owner.id,
    })
    const unrelatedPackaging = SalePackagingFaker.fake({
      id: 'unrelated-packaging',
      establishmentId,
      productId: 'another-portion',
    })
    scope.productsRepository.findById.mockImplementation(async (_, id) => {
      if (id === owner.id) return portion
      if (id === target.id) return pricedTarget
      if (id === legacyTarget.id) return legacyTarget
      if (id === inactiveTarget.id) return inactiveTarget
      return undefined
    })
    scope.productSalesConfigurationSourcesRepository.findManyByProductIds.mockResolvedValue(
      [
        ProductSalesConfigurationSourceFaker.fake({
          product: portion,
          sizes: [size, foreignSize, unrelatedSize],
          links: [link, legacyLink, inactiveLink, unrelatedLink, foreignLink],
          salePackagings: [
            brandedPackaging,
            missingBrandPackaging,
            unbrandedPackaging,
            foreignPackaging,
            unrelatedPackaging,
          ],
          brands: [brand, unrelatedBrand],
          accompanimentProducts: [pricedTarget, legacyTarget, inactiveTarget],
          accompanimentTypes: [type],
        }),
      ],
    )

    const result = await useCase.execute({
      actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
      productId: owner.id,
      input: {
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1.25,
      },
    })

    expect(result).toMatchObject({ salePrice: 3.5, unitCost: 1.2, estimatedCost: 1.5 })
    expect(scope.eventsRepository.add).toHaveBeenCalledTimes(1)
    expect(scope.eventsRepository.add.mock.calls[0][0]).toMatchObject({
      payload: {
        productId: owner.id,
        configuration: {
          sizes: [
            {
              sizeId: size.id,
              accompaniments: [
                {
                  accompanimentId: link.id,
                  basePrice: 3.5,
                  isActive: true,
                },
                {
                  accompanimentId: legacyLink.id,
                  basePrice: 0,
                  isActive: false,
                },
                {
                  accompanimentId: inactiveLink.id,
                  basePrice: 6,
                  isActive: false,
                },
              ],
            },
          ],
          salePackagings: [
            {
              salePackagingId: brandedPackaging.id,
              brandId: brand.id,
              brandName: brand.name,
              price: 18,
              isActive: true,
            },
            {
              salePackagingId: missingBrandPackaging.id,
              brandId: 'missing-brand',
              price: 19,
              isActive: false,
            },
            { salePackagingId: unbrandedPackaging.id, price: 20, isActive: true },
          ],
        },
      },
    })
  })

  it('republishes only the Portion when the link keeps the saved price and shares nothing', async () => {
    const otherPortion = ProductFaker.fake({
      id: 'portion-other',
      establishmentId,
      categories: [ProductCategory.Portion],
    })
    sourceProducts = [owner, otherPortion]
    scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
      [
        ProductAccompanimentFaker.fake({
          establishmentId,
          productId: otherPortion.id,
          accompanimentProductId: target.id,
        }),
      ],
    )

    await useCase.execute({
      actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
      productId: owner.id,
      input: {
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1.25,
        accompanimentPrice: target.accompanimentPrice,
      },
    })

    expect(scope.productsRepository.replace).not.toHaveBeenCalled()
    expect(
      scope.productAccompanimentsRepository.findManyByAccompanimentProductId,
    ).not.toHaveBeenCalled()
    expect(
      scope.productSalesConfigurationSourcesRepository.findManyByProductIds,
    ).toHaveBeenCalledExactlyOnceWith(establishmentId, [owner.id])
    expect(scope.eventsRepository.add).toHaveBeenCalledTimes(1)
  })

  it('publishes only the configurations of products with the Portion category', async () => {
    const legacyOwner = ProductFaker.fake({
      id: 'legacy-owner',
      establishmentId,
      categories: [ProductCategory.Accompaniment, ProductCategory.Resale],
    })
    sourceProducts = [owner, legacyOwner]
    scope.productsRepository.findManyByCategory.mockResolvedValue([owner])
    scope.globalAccompanimentsRepository.add.mockImplementation(async (input) =>
      GlobalAccompanimentFaker.fake({ ...input, id: 'global-new' }),
    )
    scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
      [
        ProductAccompanimentFaker.fake({
          establishmentId,
          productId: legacyOwner.id,
          accompanimentProductId: target.id,
        }),
      ],
    )

    await useCase.execute({
      actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
      productId: owner.id,
      input: {
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1.25,
        accompanimentPrice: 5,
        isGlobal: true,
      },
    })

    expect(
      scope.productSalesConfigurationSourcesRepository.findManyByProductIds,
    ).toHaveBeenCalledExactlyOnceWith(establishmentId, [owner.id, legacyOwner.id])
    expect(
      scope.eventsRepository.add.mock.calls.map(
        ([event]) => (event as ProductSalesConfigurationChangedEvent).payload.productId,
      ),
    ).toEqual([owner.id])
  })

  it('uses the primary Brand cost without changing the saved accompaniment price', async () => {
    const byBrandTarget = {
      ...target,
      stockControl: ProductStockControl.ByBrand,
      currentUnitCost: undefined,
    }
    const mainBrand = BrandFaker.fake({
      id: 'target-brand',
      productId: target.id,
      name: 'Primary packaging',
      packageQuantity: 4,
      packagePrice: 12,
    })
    scope.productsRepository.findById.mockImplementation(async (_, id) =>
      id === owner.id ? owner : byBrandTarget,
    )
    scope.brandsRepository.findManyByProductId.mockResolvedValue([mainBrand])

    await expect(
      useCase.execute({
        actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
        productId: owner.id,
        input: {
          accompanimentProductId: target.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 1.25,
        },
      }),
    ).resolves.toMatchObject({
      salePrice: 3.5,
      brandId: mainBrand.id,
      brandName: mainBrand.name,
      unitCost: 3,
      estimatedCost: 3.75,
    })
    expect(scope.brandsRepository.findManyByProductId).toHaveBeenCalledWith(target.id)
    expect(scope.productsRepository.replace).not.toHaveBeenCalled()
  })

  it('saves a zero price as the link price and the unset default, republishing only this Portion', async () => {
    currentTarget = { ...target, accompanimentPrice: undefined }
    const anotherPortion = ProductFaker.fake({
      id: 'portion-2',
      establishmentId,
      categories: [ProductCategory.Portion],
    })
    const secondLink = ProductAccompanimentFaker.fake({
      id: 'link-2',
      establishmentId,
      productId: anotherPortion.id,
      accompanimentProductId: target.id,
      accompanimentTypeId: type.id,
      accompanimentPrice: 4,
    })
    sourceProducts = [owner, anotherPortion]
    scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
      [link, secondLink],
    )

    const result = await useCase.execute({
      actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
      productId: owner.id,
      input: {
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1,
        accompanimentPrice: 0,
      },
    })

    expect(result.salePrice).toBe(0)
    expect(scope.productsRepository.replace).toHaveBeenCalledWith(
      establishmentId,
      target.id,
      { accompanimentPrice: 0 },
    )
    expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ accompanimentPrice: 0 }),
    )
    expect(scope.eventsRepository.add.mock.calls.map(([event]) => event.payload)).toEqual(
      [expect.objectContaining({ productId: owner.id })],
    )
    expect(
      scope.productSalesConfigurationSourcesRepository.findManyByProductIds,
    ).toHaveBeenCalledExactlyOnceWith(establishmentId, [owner.id])
    expect(
      scope.productAccompanimentsRepository.findManyByAccompanimentProductId,
    ).not.toHaveBeenCalled()
  })

  it('accepts the largest representable accompaniment price below the numeric column limit', async () => {
    currentTarget = { ...target, accompanimentPrice: undefined }

    await expect(
      useCase.execute({
        actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
        productId: owner.id,
        input: {
          accompanimentProductId: target.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 1,
          accompanimentPrice: 9_999_999_999_999_998,
        },
      }),
    ).resolves.toMatchObject({ salePrice: 9_999_999_999_999_998 })
    expect(scope.productsRepository.replace).toHaveBeenCalledWith(
      establishmentId,
      target.id,
      { accompanimentPrice: 9_999_999_999_999_998 },
    )
    expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledWith(
      expect.objectContaining({ accompanimentPrice: 9_999_999_999_999_998 }),
    )
  })

  it('rejects missing or invalid prices before writing the Product or link', async () => {
    currentTarget = { ...target, accompanimentPrice: undefined }
    await expect(
      useCase.execute({
        actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
        productId: owner.id,
        input: {
          accompanimentProductId: target.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 1,
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestError)

    currentTarget = { ...target, accompanimentPrice: -1 }
    await expect(
      useCase.execute({
        actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
        productId: owner.id,
        input: {
          accompanimentProductId: target.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 1,
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestError)

    currentTarget = { ...target, accompanimentPrice: undefined }
    for (const accompanimentPrice of [-0.01, 1.234, Number.NaN, 10_000_000_000_000_000]) {
      await expect(
        useCase.execute({
          actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
          productId: owner.id,
          input: {
            accompanimentProductId: target.id,
            accompanimentTypeId: type.id,
            quantityPerPortion: 1,
            accompanimentPrice,
          },
        }),
      ).rejects.toBeInstanceOf(BadRequestError)
    }
    expect(scope.productsRepository.replace).not.toHaveBeenCalled()
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()
  })

  it('rejects invalid quantity, duplicate, inactive/wrong-category, foreign type and non-manager branches before writing', async () => {
    const request = {
      actor: { id: 'manager-1', establishmentId, profile: UserProfile.Manager },
      productId: owner.id,
      input: {
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1,
      },
    }
    for (const quantityPerPortion of [
      0,
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      1.2345,
    ]) {
      await expect(
        useCase.execute({ ...request, input: { ...request.input, quantityPerPortion } }),
      ).rejects.toBeInstanceOf(BadRequestError)
    }
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    scope.productAccompanimentsRepository.findByProductAndAccompaniment.mockResolvedValue(
      link,
    )
    await expect(
      useCase.execute({ ...request, input: { ...request.input, quantityPerPortion: 1 } }),
    ).rejects.toBeInstanceOf(ConflictError)
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    scope.productAccompanimentsRepository.findByProductAndAccompaniment.mockResolvedValue(
      undefined,
    )
    scope.productsRepository.findById.mockImplementation(async (_, id) =>
      id === owner.id ? owner : { ...target, status: ProductStatus.Inactive },
    )
    await expect(
      useCase.execute({ ...request, input: { ...request.input, quantityPerPortion: 1 } }),
    ).rejects.toBeInstanceOf(BadRequestError)
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    scope.productsRepository.findById.mockImplementation(async (_, id) =>
      id === owner.id ? owner : { ...target, categories: [ProductCategory.Ingredient] },
    )
    await expect(
      useCase.execute({ ...request, input: { ...request.input, quantityPerPortion: 1 } }),
    ).rejects.toBeInstanceOf(BadRequestError)
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    scope.productsRepository.findById.mockImplementation(async (_, id) =>
      id === owner.id ? owner : target,
    )
    scope.accompanimentTypesRepository.findById.mockResolvedValue(undefined)
    await expect(
      useCase.execute({ ...request, input: { ...request.input, quantityPerPortion: 1 } }),
    ).rejects.toBeInstanceOf(NotFoundError)
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    scope.accompanimentTypesRepository.findById.mockResolvedValue(type)
    scope.productsRepository.findById.mockImplementation(async (_, id) =>
      id === owner.id ? owner : { ...target, establishmentId: 'other-establishment' },
    )
    await expect(
      useCase.execute({ ...request, input: { ...request.input, quantityPerPortion: 1 } }),
    ).rejects.toBeInstanceOf(NotFoundError)
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    scope.productsRepository.findById.mockImplementation(async () => owner)
    await expect(
      useCase.execute({
        ...request,
        input: {
          ...request.input,
          accompanimentProductId: owner.id,
          quantityPerPortion: 1,
        },
      }),
    ).rejects.toBeInstanceOf(BadRequestError)
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    const byBrandTarget = { ...target, stockControl: ProductStockControl.ByBrand }
    scope.productsRepository.findById.mockImplementation(async (_, id) =>
      id === owner.id ? owner : byBrandTarget,
    )
    scope.brandsRepository.findManyByProductId.mockResolvedValue([])
    await expect(
      useCase.execute({ ...request, input: { ...request.input, quantityPerPortion: 1 } }),
    ).rejects.toBeInstanceOf(BadRequestError)
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    for (const brand of [
      BrandFaker.fake({ productId: 'another-product', isPrimary: true }),
      BrandFaker.fake({ productId: target.id, isPrimary: false }),
    ]) {
      scope.brandsRepository.findManyByProductId.mockResolvedValue([brand])
      await expect(
        useCase.execute({
          ...request,
          input: { ...request.input, quantityPerPortion: 1 },
        }),
      ).rejects.toBeInstanceOf(BadRequestError)
    }
    expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()

    await expect(
      useCase.execute({
        ...request,
        actor: { ...request.actor, profile: UserProfile.Operator },
      }),
    ).rejects.toBeInstanceOf(AuthorizationError)
  })

  describe('global accompaniments', () => {
    const actor = { id: 'manager-1', establishmentId, profile: UserProfile.Manager }
    const portionB = ProductFaker.fake({
      id: 'portion-2',
      establishmentId,
      categories: [ProductCategory.Portion],
    })
    const portionC = ProductFaker.fake({
      id: 'portion-3',
      establishmentId,
      categories: [ProductCategory.Portion],
      status: ProductStatus.Inactive,
    })
    const portionD = ProductFaker.fake({
      id: 'portion-4',
      establishmentId,
      categories: [ProductCategory.Portion],
    })
    const portions = [owner, portionB, portionC, portionD]
    const global = GlobalAccompanimentFaker.fake({
      id: 'global-1',
      establishmentId,
      accompanimentProductId: target.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 0.5,
      accompanimentPrice: 4.25,
    })
    const individualRow = (productId: string, quantityPerPortion: number) =>
      ProductAccompanimentFaker.fake({
        id: `row-${productId}`,
        establishmentId,
        productId,
        accompanimentProductId: target.id,
        accompanimentTypeId: 'old-type',
        quantityPerPortion,
      })
    const globalRow = (productId: string) =>
      ProductAccompanimentFaker.fake({
        id: `row-${productId}`,
        establishmentId,
        productId,
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 0.5,
        globalAccompanimentId: global.id,
      })
    const globalInput = {
      accompanimentProductId: target.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 0.5,
      isGlobal: true,
    }
    const globalRequest = { actor, productId: owner.id, input: globalInput }
    const publishedProductIds = () =>
      scope.eventsRepository.add.mock.calls
        .map(([event]) =>
          event instanceof ProductSalesConfigurationChangedEvent
            ? event.payload.productId
            : undefined,
        )
        .sort()

    beforeEach(() => {
      sourceProducts = portions
      scope.productsRepository.findById.mockImplementation(
        async (_, id) => portions.find((portion) => portion.id === id) ?? currentTarget,
      )
      scope.productsRepository.findManyByCategory.mockResolvedValue(portions)
      scope.globalAccompanimentsRepository.add.mockImplementation(async (input) => ({
        ...global,
        ...input,
      }))
      scope.globalAccompanimentsRepository.replace.mockImplementation(
        async (_, id, changes) => ({ ...global, id, ...changes }),
      )
      scope.productAccompanimentsRepository.add.mockImplementation(async (input) =>
        ProductAccompanimentFaker.fake({ id: `row-${input.productId}`, ...input }),
      )
      scope.productAccompanimentsRepository.addMany.mockResolvedValue([])
    })

    it('creates one global, converts individual rows in place and adds only the missing Portion rows', async () => {
      scope.productAccompanimentsRepository.findManyByAccompanimentProductId
        .mockResolvedValueOnce([
          individualRow(portionB.id, 2),
          individualRow(portionC.id, 3),
        ])
        .mockResolvedValue(portions.map((portion) => globalRow(portion.id)))

      const result = await useCase.execute(globalRequest)

      expect(result).toMatchObject({
        id: `row-${owner.id}`,
        accompanimentProductId: target.id,
        quantityPerPortion: 0.5,
        isGlobal: true,
        hasOtherPortionLinks: false,
        salePrice: 3.5,
      })
      // The price lives on the global; converted and new rows carry none.
      expect(scope.globalAccompanimentsRepository.add).toHaveBeenCalledWith({
        establishmentId,
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 0.5,
        accompanimentPrice: 3.5,
      })
      expect(
        scope.productAccompanimentsRepository.replaceManyByAccompanimentProductId,
      ).toHaveBeenCalledWith(establishmentId, target.id, {
        accompanimentTypeId: type.id,
        quantityPerPortion: 0.5,
        globalAccompanimentId: global.id,
        accompanimentPrice: null,
      })
      expect(
        scope.productAccompanimentsRepository.add.mock.calls[0][0],
      ).not.toHaveProperty('accompanimentPrice')
      expect(scope.productsRepository.replace).not.toHaveBeenCalled()
      expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledTimes(1)
      expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledWith({
        establishmentId,
        productId: owner.id,
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 0.5,
        globalAccompanimentId: global.id,
      })
      expect(scope.productAccompanimentsRepository.addMany).toHaveBeenCalledWith([
        {
          establishmentId,
          productId: portionD.id,
          accompanimentProductId: target.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 0.5,
          globalAccompanimentId: global.id,
        },
      ])
      expect(scope.productAccompanimentsRepository.remove).not.toHaveBeenCalled()
      expect(
        scope.globalAccompanimentsRepository.add.mock.invocationCallOrder[0],
      ).toBeLessThan(
        scope.productAccompanimentsRepository.replaceManyByAccompanimentProductId.mock
          .invocationCallOrder[0],
      )
      expect(publishedProductIds()).toEqual([
        owner.id,
        portionB.id,
        portionC.id,
        portionD.id,
      ])
    })

    it('saves the supplied price on the global, writes the unset default and republishes every Portion', async () => {
      currentTarget = { ...target, accompanimentPrice: undefined }
      scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
        portions.map((portion) => globalRow(portion.id)),
      )

      const result = await useCase.execute({
        ...globalRequest,
        input: { ...globalInput, accompanimentPrice: 4 },
      })

      expect(result.salePrice).toBe(4)
      expect(scope.globalAccompanimentsRepository.add).toHaveBeenCalledWith(
        expect.objectContaining({ accompanimentPrice: 4 }),
      )
      expect(scope.productsRepository.replace).toHaveBeenCalledWith(
        establishmentId,
        target.id,
        { accompanimentPrice: 4 },
      )
      expect(publishedProductIds()).toHaveLength(portions.length)
    })

    it('stores the entered price on a new global without replacing an existing default', async () => {
      scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
        portions.map((portion) => globalRow(portion.id)),
      )

      const result = await useCase.execute({
        ...globalRequest,
        input: { ...globalInput, accompanimentPrice: 8 },
      })

      expect(scope.globalAccompanimentsRepository.add).toHaveBeenCalledWith(
        expect.objectContaining({ accompanimentPrice: 8 }),
      )
      expect(scope.productsRepository.replace).not.toHaveBeenCalled()
      expect(result.salePrice).toBe(8)
    })

    it('validates a global link like an individual link before writing anything', async () => {
      const invalidTargets = [
        {
          product: { ...target, status: ProductStatus.Inactive },
          error: BadRequestError,
        },
        {
          product: { ...target, categories: [ProductCategory.Ingredient] },
          error: BadRequestError,
        },
        { product: { ...target, accompanimentPrice: undefined }, error: BadRequestError },
        {
          product: { ...target, establishmentId: 'another-establishment' },
          error: NotFoundError,
        },
        {
          product: { ...target, stockControl: ProductStockControl.ByBrand },
          error: BadRequestError,
        },
      ]
      scope.brandsRepository.findManyByProductId.mockResolvedValue([])

      for (const { product, error } of invalidTargets) {
        currentTarget = product
        await expect(useCase.execute(globalRequest)).rejects.toBeInstanceOf(error)
      }

      expect(scope.globalAccompanimentsRepository.add).not.toHaveBeenCalled()
      expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()
      expect(scope.productAccompanimentsRepository.addMany).not.toHaveBeenCalled()
      expect(scope.eventsRepository.add).not.toHaveBeenCalled()
    })

    it('rejects a global link when this Portion already has the accompaniment', async () => {
      scope.productAccompanimentsRepository.findByProductAndAccompaniment.mockResolvedValue(
        link,
      )

      await expect(useCase.execute(globalRequest)).rejects.toThrow(
        new ConflictError('O acompanhamento já está vinculado a esta porção.'),
      )
      expect(scope.globalAccompanimentsRepository.add).not.toHaveBeenCalled()
      expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()
      expect(scope.eventsRepository.add).not.toHaveBeenCalled()
    })

    it('rejects an individual link for a global accompaniment and keeps the global untouched', async () => {
      scope.globalAccompanimentsRepository.findByAccompanimentProductId.mockResolvedValue(
        global,
      )

      for (const isGlobal of [undefined, false]) {
        await expect(
          useCase.execute({
            ...globalRequest,
            input: { ...globalInput, isGlobal },
          }),
        ).rejects.toThrow(
          new ConflictError(
            'Este acompanhamento é global. Ative “Disponível para todas as porções” para vinculá-lo a esta porção.',
          ),
        )
      }

      expect(
        scope.globalAccompanimentsRepository.findByAccompanimentProductId,
      ).toHaveBeenCalledWith(establishmentId, target.id)
      expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()
      expect(scope.globalAccompanimentsRepository.replace).not.toHaveBeenCalled()
      expect(scope.eventsRepository.add).not.toHaveBeenCalled()
    })

    it('links a removed global again with exactly one row and republishes only this Portion', async () => {
      scope.globalAccompanimentsRepository.findByAccompanimentProductId.mockResolvedValue(
        global,
      )

      const result = await useCase.execute(globalRequest)

      expect(result).toMatchObject({
        id: `row-${owner.id}`,
        isGlobal: true,
        hasOtherPortionLinks: false,
      })
      expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledTimes(1)
      expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledWith({
        establishmentId,
        productId: owner.id,
        accompanimentProductId: target.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 0.5,
        globalAccompanimentId: global.id,
      })
      // An omitted price keeps the global's own price, not the product default.
      expect(result.salePrice).toBe(4.25)
      expect(scope.productsRepository.replace).not.toHaveBeenCalled()
      expect(scope.globalAccompanimentsRepository.add).not.toHaveBeenCalled()
      expect(scope.globalAccompanimentsRepository.replace).not.toHaveBeenCalled()
      expect(
        scope.productAccompanimentsRepository.replaceManyByGlobalAccompanimentId,
      ).not.toHaveBeenCalled()
      expect(
        scope.productAccompanimentsRepository.replaceManyByAccompanimentProductId,
      ).not.toHaveBeenCalled()
      expect(scope.productAccompanimentsRepository.addMany).not.toHaveBeenCalled()
      expect(publishedProductIds()).toEqual([owner.id])
    })

    it('does not look up the other Portions when nothing shared changes', async () => {
      scope.globalAccompanimentsRepository.findByAccompanimentProductId.mockResolvedValue(
        global,
      )
      scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
        [globalRow(portionB.id), globalRow(portionC.id)],
      )

      await useCase.execute({
        ...globalRequest,
        input: { ...globalInput, accompanimentPrice: global.accompanimentPrice },
      })

      expect(
        scope.productAccompanimentsRepository.findManyByAccompanimentProductId,
      ).not.toHaveBeenCalled()
      expect(scope.globalAccompanimentsRepository.replace).not.toHaveBeenCalled()
      expect(publishedProductIds()).toEqual([owner.id])
    })

    it('applies changed shared values to the global and every row when linking again', async () => {
      const anotherType = AccompanimentTypeFaker.fake({
        id: 'another-type',
        establishmentId,
      })
      scope.accompanimentTypesRepository.findById.mockResolvedValue(anotherType)
      scope.globalAccompanimentsRepository.findByAccompanimentProductId.mockResolvedValue(
        global,
      )
      scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
        [globalRow(portionB.id)],
      )

      await useCase.execute({
        ...globalRequest,
        input: {
          ...globalInput,
          accompanimentTypeId: anotherType.id,
          quantityPerPortion: 0.75,
        },
      })

      const changes = { accompanimentTypeId: anotherType.id, quantityPerPortion: 0.75 }
      expect(scope.globalAccompanimentsRepository.replace).toHaveBeenCalledWith(
        establishmentId,
        global.id,
        { ...changes, accompanimentPrice: 4.25 },
      )
      expect(
        scope.productAccompanimentsRepository.replaceManyByGlobalAccompanimentId,
      ).toHaveBeenCalledWith(establishmentId, global.id, changes)
      expect(scope.productAccompanimentsRepository.add).toHaveBeenCalledWith({
        establishmentId,
        productId: owner.id,
        accompanimentProductId: target.id,
        ...changes,
        globalAccompanimentId: global.id,
      })
      expect(publishedProductIds()).toEqual([owner.id, portionB.id])
    })

    it("updates the global's price for every Portion when only the price is entered", async () => {
      scope.globalAccompanimentsRepository.findByAccompanimentProductId.mockResolvedValue(
        global,
      )
      scope.productAccompanimentsRepository.findManyByAccompanimentProductId.mockResolvedValue(
        [globalRow(portionB.id), globalRow(portionC.id)],
      )

      const result = await useCase.execute({
        ...globalRequest,
        input: { ...globalInput, accompanimentPrice: 6 },
      })

      expect(scope.globalAccompanimentsRepository.replace).toHaveBeenCalledWith(
        establishmentId,
        global.id,
        { accompanimentTypeId: type.id, quantityPerPortion: 0.5, accompanimentPrice: 6 },
      )
      expect(
        scope.productAccompanimentsRepository.replaceManyByGlobalAccompanimentId,
      ).not.toHaveBeenCalled()
      expect(scope.productsRepository.replace).not.toHaveBeenCalled()
      expect(result.salePrice).toBe(6)
      expect(publishedProductIds()).toEqual([owner.id, portionB.id, portionC.id])
    })

    it('requires a price when the global has none and none is entered', async () => {
      scope.globalAccompanimentsRepository.findByAccompanimentProductId.mockResolvedValue(
        {
          ...global,
          accompanimentPrice: undefined,
        },
      )

      await expect(useCase.execute(globalRequest)).rejects.toThrow(
        new BadRequestError('Informe o preço de venda do acompanhamento.'),
      )
      expect(scope.productAccompanimentsRepository.add).not.toHaveBeenCalled()
      expect(scope.globalAccompanimentsRepository.replace).not.toHaveBeenCalled()
      expect(scope.eventsRepository.add).not.toHaveBeenCalled()
    })

    it.each([
      ['quantity', { quantityPerPortion: 0.75 }],
      ['type', { accompanimentTypeId: 'another-type' }],
    ])('detects a changed shared %s when linking again', async (_, changed) => {
      scope.accompanimentTypesRepository.findById.mockResolvedValue(
        AccompanimentTypeFaker.fake({ id: 'another-type', establishmentId }),
      )
      scope.globalAccompanimentsRepository.findByAccompanimentProductId.mockResolvedValue(
        global,
      )

      await useCase.execute({
        ...globalRequest,
        input: { ...globalInput, ...changed },
      })

      expect(scope.globalAccompanimentsRepository.replace).toHaveBeenCalledTimes(1)
      expect(
        scope.productAccompanimentsRepository.replaceManyByGlobalAccompanimentId,
      ).toHaveBeenCalledTimes(1)
    })

    it('stops without publishing when persisting the Portion rows fails', async () => {
      scope.productAccompanimentsRepository.addMany.mockRejectedValue(new Error('failed'))

      await expect(useCase.execute(globalRequest)).rejects.toThrow('failed')

      expect(scope.eventsRepository.add).not.toHaveBeenCalled()
    })

    it('never reports other Portion links for a global row, even when the product has many rows', async () => {
      scope.productAccompanimentsRepository.countByAccompanimentProductId.mockResolvedValue(
        3,
      )

      await expect(useCase.execute(globalRequest)).resolves.toMatchObject({
        isGlobal: true,
        hasOtherPortionLinks: false,
      })
    })

    it('reports whether the individual accompaniment is linked to other Portions', async () => {
      const request = {
        actor,
        productId: owner.id,
        input: {
          accompanimentProductId: target.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 1.25,
        },
      }
      scope.productAccompanimentsRepository.add.mockResolvedValue(link)

      await expect(useCase.execute(request)).resolves.toMatchObject({
        isGlobal: false,
        hasOtherPortionLinks: false,
      })

      scope.productAccompanimentsRepository.countByAccompanimentProductId.mockResolvedValue(
        2,
      )
      await expect(useCase.execute(request)).resolves.toMatchObject({
        isGlobal: false,
        hasOtherPortionLinks: true,
      })
      expect(
        scope.productAccompanimentsRepository.countByAccompanimentProductId,
      ).toHaveBeenCalledWith(establishmentId, target.id)
    })
  })
})
