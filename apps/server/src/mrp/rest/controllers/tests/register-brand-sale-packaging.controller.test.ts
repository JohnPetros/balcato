import type { Product } from '@balcato/core/mrp/domain/entities'
import { ProductCategory, ProductStockControl } from '@balcato/core/mrp/domain/structures'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import type { MrpModuleFixture } from '@/mrp/fixtures/mrp-module-fixture'
import {
  createProduct,
  createSalePackaging,
  findSalesConfigurationPayloads,
  foreignManagerRequestAuthorization,
  managerRequestAuthorization,
  operatorRequestAuthorization,
  prepareMrpFixture,
  resetMrpFixture,
} from './mrp-controller-test-helpers'

describe('Register Brand Sale Packaging Controller [POST /products/:productId/brands/:brandId/sale-packagings]', () => {
  let fixture: MrpModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => ({ fixture, auth } = await prepareMrpFixture()))
  beforeEach(async () => resetMrpFixture(fixture, auth))
  afterAll(async () => fixture?.close())

  const pack = { name: 'Pack com 6', quantity: 6, price: 60.5 }

  function addByBrandResale(name = 'Refrigerante') {
    return fixture.addProduct(
      createProduct({
        name,
        categories: [ProductCategory.Resale],
        stockControl: ProductStockControl.ByBrand,
      }),
    )
  }

  function addBrand(product: Product, name: string, isPrimary = true) {
    return fixture.addBrand({
      productId: product.id,
      name,
      packageQuantity: 1,
      packagePrice: 10,
      isPrimary,
    })
  }

  function register(
    productId: string,
    brandId: string,
    body: unknown,
    authorization: string | null = managerRequestAuthorization(),
  ) {
    const call = request(fixture.app.getHttpServer()).post(
      `/products/${productId}/brands/${brandId}/sale-packagings`,
    )
    if (authorization) call.set('Cookie', authorization)
    return call.send(body as object)
  }

  function findStored(product: Product) {
    return fixture.salePackagings.findManyByProductId(product.establishmentId, product.id)
  }

  it('adds to the brand list only and accepts a name used by another brand', async () => {
    const product = await addByBrandResale()
    const first = await addBrand(product, 'First')
    const second = await addBrand(product, 'Second', false)
    const existing = await fixture.addSalePackaging(
      createSalePackaging(product, { brandId: first.id, name: 'Pack com 6' }),
    )

    const response = await register(product.id, second.id, pack)

    expect(response.status).toBe(201)
    expect(response.body.mode).toBe('resale-by-brand')
    const lists = response.body.salePackagingLists as Array<{
      brand: { id: string }
      salePackagings: Array<{ id: string }>
    }>
    expect(
      lists.find((list) => list.brand.id === first.id)?.salePackagings,
    ).toMatchObject([{ id: existing.id }])
    expect(
      lists.find((list) => list.brand.id === second.id)?.salePackagings,
    ).toMatchObject([{ ...pack, isActive: true, position: 0 }])
    const added = (await findStored(product)).find(
      (salePackaging) => salePackaging.brandId === second.id,
    )
    expect(added).toMatchObject({ ...pack, isActive: true, position: 0 })

    const payloads = await findSalesConfigurationPayloads(fixture)
    expect(payloads).toHaveLength(1)
    expect(payloads[0]?.configuration?.salePackagings).toContainEqual({
      salePackagingId: added?.id,
      brandId: second.id,
      brandName: 'Second',
      ...pack,
      isActive: true,
    })
  })

  it('rejects a name already in the brand list', async () => {
    const product = await addByBrandResale()
    const brand = await addBrand(product, 'First')
    await fixture.addSalePackaging(
      createSalePackaging(product, { brandId: brand.id, name: 'Pack com 6' }),
    )

    const response = await register(product.id, brand.id, {
      ...pack,
      name: 'pack COM 6',
    })

    expect(response.status).toBe(409)
    await expect(findStored(product)).resolves.toHaveLength(1)
  })

  it('rejects missing or foreign brands, malformed input and the Single mode', async () => {
    const product = await addByBrandResale()
    const brand = await addBrand(product, 'First')
    const other = await addByBrandResale('Other')
    const foreignBrand = await addBrand(other, 'Foreign')
    const single = await fixture.addProduct(
      createProduct({ name: 'Single', categories: [ProductCategory.Resale] }),
    )

    expect((await register(product.id, crypto.randomUUID(), pack)).status).toBe(404)
    expect((await register(product.id, foreignBrand.id, pack)).status).toBe(404)
    expect((await register(product.id, 'not-a-uuid', pack)).status).toBe(400)
    expect((await register(product.id, brand.id, { ...pack, quantity: 0 })).status).toBe(
      422,
    )
    expect((await register(single.id, brand.id, pack)).status).toBe(400)
    await expect(findStored(product)).resolves.toEqual([])
    await expect(findStored(single)).resolves.toEqual([])
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('enforces authentication, Manager authorization and the tenant', async () => {
    const product = await addByBrandResale()
    const brand = await addBrand(product, 'First')

    expect((await register(product.id, brand.id, pack, null)).status).toBe(401)
    expect(
      (await register(product.id, brand.id, pack, operatorRequestAuthorization())).status,
    ).toBe(403)
    expect(
      (await register(product.id, brand.id, pack, foreignManagerRequestAuthorization()))
        .status,
    ).toBe(404)
    await expect(findStored(product)).resolves.toEqual([])
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('no longer serves the brand Resale configuration route', async () => {
    const product = await addByBrandResale()
    const brand = await addBrand(product, 'First')

    const response = await request(fixture.app.getHttpServer())
      .put(`/products/${product.id}/brands/${brand.id}/resale-configuration`)
      .set('Cookie', managerRequestAuthorization())
      .send({ price: 10, isActive: true })

    expect(response.status).toBe(404)
    await expect(findStored(product)).resolves.toEqual([])
  })
})
