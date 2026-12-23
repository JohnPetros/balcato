import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  ProductCategory,
  ProductStatus,
  ProductStockControl,
  ProductUnit,
} from '@balcato/core/mrp/domain/structures'

import type { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import {
  PdvModuleFixture,
  managerRequestAuthorization,
  operatorRequestAuthorization,
  preparePdvFixture,
  resetPdvFixture,
} from '@/pdv/fixtures/pdv-module-fixture'

import {
  CATALOG_SEARCH,
  addAvailableCatalogResale,
  addStock,
  missingProductFields,
  namesOf,
  seedSalesCatalog,
  undocumentedProductFields,
} from './sales-catalog-controller-test-helpers'
import { productCreate } from './combo-controller-test-helpers'

describe('List Order Catalog Controller [GET /orders/catalog]', () => {
  let fixture: PdvModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => ({ fixture, auth } = await preparePdvFixture()))
  beforeEach(async () => resetPdvFixture(fixture, auth))
  afterAll(async () => fixture?.close())

  function getCatalog(query: string, cookie = managerRequestAuthorization()) {
    return request(fixture.app.getHttpServer())
      .get(`/orders/catalog${query}`)
      .set('Cookie', cookie)
  }

  function summarize(item: {
    productId: string
    name: string
    availability: string
    isAvailable: boolean
  }) {
    const { productId, name, availability, isAvailable } = item
    return { productId, name, availability, isAvailable }
  }

  it('returns only available products by default, including a free product in stock', async () => {
    const seeded = await seedSalesCatalog(fixture)

    const response = await getCatalog('?pageSize=50')
    const whitespace = await getCatalog('?pageSize=50&search=%20%20%20')

    const available = seeded.filter(({ availability }) => availability === 'available')
    expect(available).toHaveLength(6)
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({
      page: 1,
      pageSize: 50,
      total: 6,
      totalPages: 1,
    })
    expect(namesOf(response.body.items)).toEqual(namesOf(available))
    expect(response.body.items).toEqual(
      expect.arrayContaining(
        available.map(({ id }) =>
          expect.objectContaining({
            productId: id,
            availability: 'available',
            isAvailable: true,
          }),
        ),
      ),
    )
    expect(whitespace.status).toBe(200)
    expect(whitespace.body).toEqual(response.body)
  })

  it('reveals every matching availability in name order when searching', async () => {
    const seeded = await seedSalesCatalog(fixture)

    const response = await getCatalog(`?pageSize=50&search=${CATALOG_SEARCH}`)
    const trimmed = await getCatalog(`?pageSize=50&search=%20${CATALOG_SEARCH}%20`)

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ total: 18, totalPages: 1 })
    expect(response.body.items.map(summarize)).toEqual(
      seeded.map(({ id, name, availability }) => ({
        productId: id,
        name,
        availability,
        isAvailable: availability === 'available',
      })),
    )
    expect(trimmed.body).toEqual(response.body)
  })

  it('adds only availability to the existing product fields', async () => {
    await seedSalesCatalog(fixture)

    const response = await getCatalog(`?pageSize=50&search=${CATALOG_SEARCH}`)

    expect(response.body.items).toHaveLength(18)
    for (const item of response.body.items) {
      expect(undocumentedProductFields(item)).toEqual([])
      expect(missingProductFields(item)).toEqual([])
    }
  })

  it('classifies Portion, single-stock Resale and by-brand Resale by their own prices and stock', async () => {
    const seeded = await seedSalesCatalog(fixture)

    const response = await getCatalog(`?pageSize=50&search=${CATALOG_SEARCH}`)

    for (const product of seeded) {
      const item = response.body.items.find(
        ({ productId }: { productId: string }) => productId === product.id,
      )
      expect(item, product.name).toMatchObject({
        kind: product.kind,
        stockControl: product.variant === 'brand-resale' ? 'by-brand' : 'single',
        availability: product.availability,
        isAvailable: product.availability === 'available',
      })
    }
    expect(seeded.map(({ availability }) => availability)).toEqual(
      expect.arrayContaining(['available', 'out_of_stock', 'missing_price']),
    )
  })

  it('returns each sale packaging in sale order, available against its own balance', async () => {
    const establishmentId = PdvModuleFixture.accounts.establishmentId
    const createResale = (name: string, stockControl: ProductStockControl) =>
      fixture.addProduct(
        productCreate({
          establishmentId,
          name,
          categories: [ProductCategory.Resale],
          stockControl,
        }),
      )
    const single = await createResale('Packed bar', ProductStockControl.Single)
    const unit = await fixture.addUnitSalePackaging(single, { price: 4 })
    const pack = await fixture.addUnitSalePackaging(single, {
      name: 'Pack 6',
      quantity: 6,
      price: 21,
      position: 1,
    })
    await fixture.stockBalances.initialize(single.id)
    await fixture.stockBalances.add({ productId: single.id }, 5)
    const byBrand = await createResale('Popsicle', ProductStockControl.ByBrand)
    const [kibon, froneri] = await Promise.all(
      ['Kibon', 'Froneri'].map((name, index) =>
        fixture.addBrand({
          productId: byBrand.id,
          name,
          packageQuantity: 1,
          packagePrice: 10,
          isPrimary: index === 0,
        }),
      ),
    )
    const kibonUnit = await fixture.addUnitSalePackaging(byBrand, {
      brandId: kibon?.id,
      price: 6,
    })
    const kibonBox = await fixture.addUnitSalePackaging(byBrand, {
      brandId: kibon?.id,
      name: 'Caixa com 12',
      quantity: 12,
      price: 60,
      isActive: false,
      position: 1,
    })
    const froneriUnit = await fixture.addUnitSalePackaging(byBrand, {
      brandId: froneri?.id,
      price: 7,
    })
    await addStock(fixture, byBrand.id, true, kibon?.id)
    await addStock(fixture, byBrand.id, false, froneri?.id)

    const response = await getCatalog('?page=1&pageSize=20')

    const itemOf = (productId: string) =>
      response.body.items.find(
        (item: { productId: string }) => item.productId === productId,
      )
    expect(response.status).toBe(200)
    expect(itemOf(single.id)).toMatchObject({
      isAvailable: true,
      availableQuantity: 5,
      resaleBrands: [],
      salePackagings: [
        {
          salePackagingId: unit.id,
          name: 'Unidade',
          quantity: 1,
          basePrice: 4,
          isActive: true,
          isAvailable: true,
        },
        {
          salePackagingId: pack.id,
          name: 'Pack 6',
          quantity: 6,
          basePrice: 21,
          isActive: true,
          isAvailable: false,
        },
      ],
    })
    expect(itemOf(byBrand.id)).toMatchObject({
      isAvailable: true,
      salePackagings: [],
    })
    expect(itemOf(byBrand.id).resaleBrands).toEqual(
      expect.arrayContaining([
        {
          brandId: kibon?.id,
          name: 'Kibon',
          isActive: true,
          isAvailable: true,
          availableQuantity: 10,
          salePackagings: [
            expect.objectContaining({
              salePackagingId: kibonUnit.id,
              isAvailable: true,
            }),
            expect.objectContaining({
              salePackagingId: kibonBox.id,
              isActive: false,
              isAvailable: false,
            }),
          ],
        },
        {
          brandId: froneri?.id,
          name: 'Froneri',
          isActive: true,
          isAvailable: false,
          availableQuantity: 0,
          salePackagings: [
            expect.objectContaining({
              salePackagingId: froneriUnit.id,
              isAvailable: false,
            }),
          ],
        },
      ]),
    )
  })

  it('narrows by kind without revealing unavailable products unless searching', async () => {
    const seeded = await seedSalesCatalog(fixture)
    const ofKind = (kind: string) => seeded.filter((product) => product.kind === kind)

    const portions = await getCatalog('?pageSize=50&kind=portion')
    const resales = await getCatalog('?pageSize=50&kind=resale')
    const searchedPortions = await getCatalog(
      `?pageSize=50&kind=portion&search=${CATALOG_SEARCH}`,
    )
    const searchedResales = await getCatalog(
      `?pageSize=50&kind=resale&search=${CATALOG_SEARCH}`,
    )

    const availableOf = (kind: string) =>
      ofKind(kind).filter(({ availability }) => availability === 'available')
    expect(namesOf(portions.body.items)).toEqual(namesOf(availableOf('portion')))
    expect(namesOf(resales.body.items)).toEqual(namesOf(availableOf('resale')))
    expect(resales.body.total).toBe(4)
    expect(namesOf(searchedPortions.body.items)).toEqual(namesOf(ofKind('portion')))
    expect(namesOf(searchedResales.body.items)).toEqual(namesOf(ofKind('resale')))
    expect(searchedResales.body.total).toBe(12)
  })

  it('counts and paginates only the returned set', async () => {
    const seeded = await seedSalesCatalog(fixture)
    const available = seeded.filter(({ availability }) => availability === 'available')

    const defaultFirst = await getCatalog('?pageSize=1&page=1')
    const defaultSecond = await getCatalog('?pageSize=1&page=2')
    const searchedFirst = await getCatalog(`?pageSize=1&page=1&search=${CATALOG_SEARCH}`)
    const searchedSecond = await getCatalog(`?pageSize=1&page=2&search=${CATALOG_SEARCH}`)
    const beyond = await getCatalog('?pageSize=1&page=7')

    expect(defaultFirst.body).toMatchObject({
      page: 1,
      pageSize: 1,
      total: 6,
      totalPages: 6,
    })
    expect(namesOf(defaultFirst.body.items)).toEqual([available[0]?.name])
    expect(namesOf(defaultSecond.body.items)).toEqual([available[1]?.name])
    expect(searchedFirst.body).toMatchObject({ pageSize: 1, total: 18, totalPages: 18 })
    expect(namesOf(searchedFirst.body.items)).toEqual([seeded[0]?.name])
    expect(namesOf(searchedSecond.body.items)).toEqual([seeded[1]?.name])
    expect(beyond.status).toBe(200)
    expect(beyond.body).toMatchObject({ items: [], total: 6, totalPages: 6 })
  })

  it('never returns a same-named product from another establishment', async () => {
    const [seeded] = await seedSalesCatalog(fixture)
    await addAvailableCatalogResale(
      fixture,
      seeded?.name ?? '',
      PdvModuleFixture.accounts.foreignEstablishmentId,
    )

    const searched = await getCatalog(
      `?pageSize=50&search=${encodeURIComponent(seeded?.name ?? '')}`,
    )
    const defaultList = await getCatalog('?pageSize=50')

    expect(searched.status).toBe(200)
    expect(
      searched.body.items.map(({ productId }: { productId: string }) => productId),
    ).toEqual([seeded?.id])
    expect(defaultList.body.total).toBe(6)
  })

  it('returns the catalog to managers and operators but not to anonymous callers', async () => {
    await seedSalesCatalog(fixture)

    const manager = await getCatalog('?page=1&pageSize=20')
    const operator = await getCatalog(
      '?page=1&pageSize=20',
      operatorRequestAuthorization(),
    )
    const anonymous = await request(fixture.app.getHttpServer()).get(
      '/orders/catalog?page=1&pageSize=20',
    )

    expect(manager.status).toBe(200)
    expect(manager.body.total).toBe(6)
    expect(operator.status).toBe(200)
    expect(operator.body).toEqual(manager.body)
    expect(anonymous.status).toBe(401)
  })

  it('rejects malformed queries before the use case', async () => {
    const response = await getCatalog('?pageSize=51')

    expect(response.status).toBe(422)
    expect(response.body).not.toHaveProperty('items')
  })

  it('uses saved accompaniment price once and leaves unconfigured legacy links unavailable', async () => {
    const product = await fixture.addProduct({
      establishmentId: PdvModuleFixture.accounts.establishmentId,
      name: 'Portion with topping',
      unit: ProductUnit.Unit,
      categories: [ProductCategory.Portion],
      stockControl: ProductStockControl.Single,
      status: ProductStatus.Active,
      allowNegativeStock: false,
      idealStock: 0,
      currentUnitCost: 2,
    })
    const size = await fixture.addProductSize({
      establishmentId: product.establishmentId,
      productId: product.id,
      name: 'Regular',
      quantity: 1,
      price: 10,
      isActive: true,
    })
    await addStock(fixture, product.id, true)
    const topping = await fixture.addProduct({
      establishmentId: product.establishmentId,
      name: 'Topping',
      unit: ProductUnit.Unit,
      categories: [ProductCategory.Accompaniment],
      stockControl: ProductStockControl.Single,
      status: ProductStatus.Active,
      allowNegativeStock: false,
      idealStock: 0,
      currentUnitCost: 0.03,
      accompanimentPrice: 1.5,
    })
    const legacyTopping = await fixture.addProduct({
      establishmentId: product.establishmentId,
      name: 'Legacy topping',
      unit: ProductUnit.Unit,
      categories: [ProductCategory.Accompaniment],
      stockControl: ProductStockControl.Single,
      status: ProductStatus.Active,
      allowNegativeStock: false,
      idealStock: 0,
      currentUnitCost: 5,
      accompanimentPrice: 9,
    })
    const freeTopping = await fixture.addProduct({
      establishmentId: product.establishmentId,
      name: 'Free topping',
      unit: ProductUnit.Unit,
      categories: [ProductCategory.Accompaniment],
      stockControl: ProductStockControl.Single,
      status: ProductStatus.Active,
      allowNegativeStock: false,
      idealStock: 0,
      currentUnitCost: 5,
      accompanimentPrice: 7,
    })
    const type = await fixture.addAccompanimentType({
      establishmentId: product.establishmentId,
      name: 'Toppings',
    })
    await Promise.all(
      [topping, legacyTopping, freeTopping].map(async (target) => {
        await fixture.stockBalances.initialize(target.id)
        await fixture.stockBalances.add({ productId: target.id }, 20)
      }),
    )
    const accompaniment = await fixture.addProductAccompaniment({
      establishmentId: product.establishmentId,
      productId: product.id,
      accompanimentProductId: topping.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 2.5,
      accompanimentPrice: 3.25,
    })
    const legacyAccompaniment = await fixture.addProductAccompaniment({
      establishmentId: product.establishmentId,
      productId: product.id,
      accompanimentProductId: legacyTopping.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 3,
    })
    const freeAccompaniment = await fixture.addProductAccompaniment({
      establishmentId: product.establishmentId,
      productId: product.id,
      accompanimentProductId: freeTopping.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 4,
      accompanimentPrice: 0,
    })

    const response = await request(fixture.app.getHttpServer())
      .get('/orders/catalog?page=1&pageSize=20')
      .set('Cookie', managerRequestAuthorization())

    expect(response.status).toBe(200)
    const catalogProduct = response.body.items.find(
      (item: { productId: string }) => item.productId === product.id,
    )
    expect(catalogProduct).toBeDefined()
    expect(catalogProduct.sizes).toEqual([
      expect.objectContaining({
        sizeId: size.id,
        basePrice: 10,
      }),
    ])
    expect(catalogProduct.sizes[0].accompaniments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accompanimentId: accompaniment.id,
          quantityPerPortion: 2.5,
          basePrice: 3.25,
          isActive: true,
          isAvailable: true,
        }),
        expect.objectContaining({
          accompanimentId: legacyAccompaniment.id,
          quantityPerPortion: 3,
          basePrice: 0,
          isActive: false,
          isAvailable: false,
        }),
        expect.objectContaining({
          accompanimentId: freeAccompaniment.id,
          quantityPerPortion: 4,
          basePrice: 0,
          isActive: true,
          isAvailable: true,
        }),
      ]),
    )
  })
  it('offers a global accompaniment exactly like an individual one and shows an inactive global unavailable', async () => {
    const product = await fixture.addProduct({
      establishmentId: PdvModuleFixture.accounts.establishmentId,
      name: 'Portion with global topping',
      unit: ProductUnit.Unit,
      categories: [ProductCategory.Portion],
      stockControl: ProductStockControl.Single,
      status: ProductStatus.Active,
      allowNegativeStock: false,
      idealStock: 0,
      currentUnitCost: 2,
    })
    const size = await fixture.addProductSize({
      establishmentId: product.establishmentId,
      productId: product.id,
      name: 'Regular',
      quantity: 1,
      price: 10,
      isActive: true,
    })
    await addStock(fixture, product.id, true)
    const createTopping = (name: string, accompanimentPrice: number) =>
      fixture.addProduct({
        establishmentId: product.establishmentId,
        name,
        unit: ProductUnit.Unit,
        categories: [ProductCategory.Accompaniment],
        stockControl: ProductStockControl.Single,
        status: ProductStatus.Active,
        allowNegativeStock: false,
        idealStock: 0,
        currentUnitCost: 0.03,
        accompanimentPrice,
      })
    // The Accompaniment products' own prices are only defaults: the catalog reads the link's price
    // (individual) or the global record's price (global), so these values must never show up.
    const individualTopping = await createTopping('Individual topping', 11)
    const globalTopping = await createTopping('Global topping', 12)
    const freeGlobalTopping = await createTopping('Free global topping', 13)
    const type = await fixture.addAccompanimentType({
      establishmentId: product.establishmentId,
      name: 'Toppings',
    })
    for (const target of [individualTopping, globalTopping, freeGlobalTopping]) {
      await fixture.stockBalances.initialize(target.id)
      await fixture.stockBalances.add({ productId: target.id }, 20)
    }
    const individual = await fixture.addProductAccompaniment({
      establishmentId: product.establishmentId,
      productId: product.id,
      accompanimentProductId: individualTopping.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 2,
      accompanimentPrice: 2,
    })
    const global = await fixture.addGlobalAccompaniment({
      establishmentId: product.establishmentId,
      accompanimentProductId: globalTopping.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 1.5,
      accompanimentPrice: 3.5,
    })
    const freeGlobal = await fixture.addGlobalAccompaniment({
      establishmentId: product.establishmentId,
      accompanimentProductId: freeGlobalTopping.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 0.5,
      accompanimentPrice: 0,
    })
    const [globalRow, freeGlobalRow] = await fixture.productAccompaniments.addMany([
      {
        establishmentId: product.establishmentId,
        productId: product.id,
        accompanimentProductId: globalTopping.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1.5,
        globalAccompanimentId: global.id,
      },
      {
        establishmentId: product.establishmentId,
        productId: product.id,
        accompanimentProductId: freeGlobalTopping.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 0.5,
        globalAccompanimentId: freeGlobal.id,
      },
    ])

    const available = await request(fixture.app.getHttpServer())
      .get('/orders/catalog?page=1&pageSize=20')
      .set('Cookie', operatorRequestAuthorization())
    await fixture.products.replace(globalTopping.establishmentId, globalTopping.id, {
      status: ProductStatus.Inactive,
    })
    const afterInactivation = await request(fixture.app.getHttpServer())
      .get('/orders/catalog?page=1&pageSize=20')
      .set('Cookie', operatorRequestAuthorization())

    const accompanimentsOf = (response: request.Response) =>
      response.body.items.find(
        (item: { productId: string }) => item.productId === product.id,
      ).sizes[0].accompaniments
    expect(available.status).toBe(200)
    expect(
      available.body.items.find(
        (item: { productId: string }) => item.productId === product.id,
      ).sizes[0].sizeId,
    ).toBe(size.id)
    expect(accompanimentsOf(available)).toHaveLength(3)
    expect(accompanimentsOf(available)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accompanimentId: individual.id,
          quantityPerPortion: 2,
          basePrice: 2,
          isActive: true,
          isAvailable: true,
        }),
        expect.objectContaining({
          accompanimentId: globalRow.id,
          quantityPerPortion: 1.5,
          basePrice: 3.5,
          isActive: true,
          isAvailable: true,
        }),
        expect.objectContaining({
          accompanimentId: freeGlobalRow.id,
          quantityPerPortion: 0.5,
          basePrice: 0,
          isActive: true,
          isAvailable: true,
        }),
      ]),
    )
    expect(afterInactivation.status).toBe(200)
    expect(accompanimentsOf(afterInactivation)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          accompanimentId: globalRow.id,
          isActive: false,
          isAvailable: false,
        }),
        expect.objectContaining({
          accompanimentId: individual.id,
          isActive: true,
          isAvailable: true,
        }),
      ]),
    )
  })

  it('offers the same accompaniment at each portion link price and keeps a link without price inactive', async () => {
    const establishmentId = PdvModuleFixture.accounts.establishmentId
    const createPortion = async (name: string) => {
      const portion = await fixture.addProduct({
        establishmentId,
        name,
        unit: ProductUnit.Unit,
        categories: [ProductCategory.Portion],
        stockControl: ProductStockControl.Single,
        status: ProductStatus.Active,
        allowNegativeStock: false,
        idealStock: 0,
        currentUnitCost: 2,
      })
      await fixture.addProductSize({
        establishmentId,
        productId: portion.id,
        name: 'Regular',
        quantity: 1,
        price: 10,
        isActive: true,
      })
      await addStock(fixture, portion.id, true)
      return portion
    }
    const portionA = await createPortion('Portion A')
    const portionB = await createPortion('Portion B')
    const portionC = await createPortion('Portion C')
    const topping = await fixture.addProduct({
      establishmentId,
      name: 'Shared topping',
      unit: ProductUnit.Unit,
      categories: [ProductCategory.Accompaniment],
      stockControl: ProductStockControl.Single,
      status: ProductStatus.Active,
      allowNegativeStock: false,
      idealStock: 0,
      currentUnitCost: 0.03,
      accompanimentPrice: 5,
    })
    const type = await fixture.addAccompanimentType({ establishmentId, name: 'Toppings' })
    await fixture.stockBalances.initialize(topping.id)
    await fixture.stockBalances.add({ productId: topping.id }, 20)
    const link = (productId: string, accompanimentPrice?: number) =>
      fixture.addProductAccompaniment({
        establishmentId,
        productId,
        accompanimentProductId: topping.id,
        accompanimentTypeId: type.id,
        quantityPerPortion: 1,
        accompanimentPrice,
      })
    const linkA = await link(portionA.id, 4)
    const linkB = await link(portionB.id, 8)
    const linkC = await link(portionC.id)

    const response = await getCatalog('?page=1&pageSize=20')

    const accompanimentsOf = (productId: string) =>
      response.body.items.find(
        (item: { productId: string }) => item.productId === productId,
      ).sizes[0].accompaniments
    expect(response.status).toBe(200)
    expect(accompanimentsOf(portionA.id)).toEqual([
      expect.objectContaining({
        accompanimentId: linkA.id,
        basePrice: 4,
        isActive: true,
        isAvailable: true,
      }),
    ])
    expect(accompanimentsOf(portionB.id)).toEqual([
      expect.objectContaining({
        accompanimentId: linkB.id,
        basePrice: 8,
        isActive: true,
        isAvailable: true,
      }),
    ])
    expect(accompanimentsOf(portionC.id)).toEqual([
      expect.objectContaining({
        accompanimentId: linkC.id,
        basePrice: 0,
        isActive: false,
        isAvailable: false,
      }),
    ])
  })

  it('keeps a global accompaniment without a price inactive and shows its price on every row', async () => {
    const establishmentId = PdvModuleFixture.accounts.establishmentId
    const portions = await Promise.all(
      ['Global portion A', 'Global portion B'].map(async (name) => {
        const portion = await fixture.addProduct({
          establishmentId,
          name,
          unit: ProductUnit.Unit,
          categories: [ProductCategory.Portion],
          stockControl: ProductStockControl.Single,
          status: ProductStatus.Active,
          allowNegativeStock: false,
          idealStock: 0,
          currentUnitCost: 2,
        })
        await fixture.addProductSize({
          establishmentId,
          productId: portion.id,
          name: 'Regular',
          quantity: 1,
          price: 10,
          isActive: true,
        })
        await addStock(fixture, portion.id, true)
        return portion
      }),
    )
    const createTopping = async (name: string) => {
      const topping = await fixture.addProduct({
        establishmentId,
        name,
        unit: ProductUnit.Unit,
        categories: [ProductCategory.Accompaniment],
        stockControl: ProductStockControl.Single,
        status: ProductStatus.Active,
        allowNegativeStock: false,
        idealStock: 0,
        currentUnitCost: 0.03,
        accompanimentPrice: 6,
      })
      await fixture.stockBalances.initialize(topping.id)
      await fixture.stockBalances.add({ productId: topping.id }, 20)
      return topping
    }
    const pricedTopping = await createTopping('Priced global topping')
    const unpricedTopping = await createTopping('Unpriced global topping')
    const type = await fixture.addAccompanimentType({ establishmentId, name: 'Toppings' })
    const pricedGlobal = await fixture.addGlobalAccompaniment({
      establishmentId,
      accompanimentProductId: pricedTopping.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 1,
      accompanimentPrice: 2.75,
    })
    const unpricedGlobal = await fixture.addGlobalAccompaniment({
      establishmentId,
      accompanimentProductId: unpricedTopping.id,
      accompanimentTypeId: type.id,
      quantityPerPortion: 1,
    })
    const rows = await fixture.productAccompaniments.addMany(
      portions.flatMap((portion) => [
        {
          establishmentId,
          productId: portion.id,
          accompanimentProductId: pricedTopping.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 1,
          globalAccompanimentId: pricedGlobal.id,
        },
        {
          establishmentId,
          productId: portion.id,
          accompanimentProductId: unpricedTopping.id,
          accompanimentTypeId: type.id,
          quantityPerPortion: 1,
          globalAccompanimentId: unpricedGlobal.id,
        },
      ]),
    )

    const response = await getCatalog('?page=1&pageSize=20')

    expect(response.status).toBe(200)
    for (const portion of portions) {
      const accompaniments = response.body.items.find(
        (item: { productId: string }) => item.productId === portion.id,
      ).sizes[0].accompaniments
      const priced = rows.find(
        (row) =>
          row.productId === portion.id && row.accompanimentProductId === pricedTopping.id,
      )
      const unpriced = rows.find(
        (row) =>
          row.productId === portion.id &&
          row.accompanimentProductId === unpricedTopping.id,
      )
      expect(accompaniments).toHaveLength(2)
      expect(accompaniments).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            accompanimentId: priced?.id,
            basePrice: 2.75,
            isActive: true,
            isAvailable: true,
          }),
          expect.objectContaining({
            accompanimentId: unpriced?.id,
            basePrice: 0,
            isActive: false,
            isAvailable: false,
          }),
        ]),
      )
    }
  })
})
