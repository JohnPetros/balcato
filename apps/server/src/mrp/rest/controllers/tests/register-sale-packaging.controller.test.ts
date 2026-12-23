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
  latestIso,
  managerRequestAuthorization,
  operatorRequestAuthorization,
  prepareMrpFixture,
  resetMrpFixture,
} from './mrp-controller-test-helpers'

describe('Register Sale Packaging Controller [POST /products/:productId/sale-packagings]', () => {
  let fixture: MrpModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => ({ fixture, auth } = await prepareMrpFixture()))
  beforeEach(async () => resetMrpFixture(fixture, auth))
  afterAll(async () => fixture?.close())

  const pack = { name: 'Pack com 6', quantity: 6, price: 60.5 }

  function addResale() {
    return fixture.addProduct(createProduct({ categories: [ProductCategory.Resale] }))
  }

  function register(
    productId: string,
    body: unknown,
    authorization: string | null = managerRequestAuthorization(),
  ) {
    const call = request(fixture.app.getHttpServer()).post(
      `/products/${productId}/sale-packagings`,
    )
    if (authorization) call.set('Cookie', authorization)
    return call.send(body as object)
  }

  it('adds an active packaging last in the list and publishes the complete configuration', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))

    const response = await register(product.id, { ...pack, name: ' Pack com 6 ' })

    expect(response.status).toBe(201)
    expect(response.body).toMatchObject({
      mode: 'resale-single',
      salePackagingLists: [
        {
          isPrimaryBrand: false,
          salePackagings: [
            { id: unit.id, name: 'Unidade', position: 0 },
            { ...pack, isActive: true, position: 1 },
          ],
        },
      ],
    })
    const stored = await fixture.salePackagings.findManyByProductId(
      product.establishmentId,
      product.id,
    )
    expect(stored).toHaveLength(2)
    const added = stored[1]
    expect(added).toMatchObject({ ...pack, isActive: true, position: 1 })

    const payloads = await findSalesConfigurationPayloads(fixture)
    expect(payloads).toHaveLength(1)
    expect(payloads[0]?.configuration?.salePackagings).toEqual([
      {
        salePackagingId: unit.id,
        name: 'Unidade',
        quantity: 1,
        price: 10,
        isActive: true,
      },
      { salePackagingId: added?.id, ...pack, isActive: true },
    ])
    expect(payloads[0]?.configuration?.updatedAt).toBe(
      latestIso(product.updatedAt, unit.updatedAt, added?.updatedAt ?? new Date(0)),
    )
  })

  it('accepts a zero price and decimal quantities and large prices', async () => {
    const product = await addResale()

    const free = await register(product.id, { name: 'Brinde', quantity: 1, price: 0 })
    const bulk = await register(product.id, {
      name: 'Atacado',
      quantity: 1.234,
      price: 1_234_567.89,
    })

    expect(free.status).toBe(201)
    expect(bulk.status).toBe(201)
    await expect(
      fixture.salePackagings.findManyByProductId(product.establishmentId, product.id),
    ).resolves.toMatchObject([
      { name: 'Brinde', price: 0, position: 0 },
      { name: 'Atacado', quantity: 1.234, price: 1_234_567.89, position: 1 },
    ])
  })

  it.each([
    ['a zero quantity', { ...pack, quantity: 0 }],
    ['a quantity with four decimals', { ...pack, quantity: 1.2345 }],
    ['a negative price', { ...pack, price: -1 }],
    ['a price with three decimals', { ...pack, price: 1.234 }],
    ['a price at the numeric limit', { ...pack, price: 10_000_000_000_000_000 }],
    ['an empty name', { ...pack, name: '  ' }],
    ['a name over 120 characters', { ...pack, name: 'a'.repeat(121) }],
    ['a missing price', { name: 'Pack', quantity: 1 }],
    ['an unknown key', { ...pack, isActive: false }],
  ])('rejects %s as malformed without saving anything', async (_name, body) => {
    const product = await addResale()

    const response = await register(product.id, body)

    expect(response.status).toBe(422)
    await expect(
      fixture.salePackagings.findManyByProductId(product.establishmentId, product.id),
    ).resolves.toEqual([])
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('rejects a name already in the list, ignoring case and spaces', async () => {
    const product = await addResale()
    await fixture.addSalePackaging(
      createSalePackaging(product, { name: 'Pack com 6', isActive: false }),
    )

    const response = await register(product.id, { ...pack, name: ' PACK COM 6 ' })

    expect(response.status).toBe(409)
    expect(response.body.message).toBe(
      'Já existe uma embalagem com este nome neste produto.',
    )
    await expect(
      fixture.salePackagings.findManyByProductId(product.establishmentId, product.id),
    ).resolves.toHaveLength(1)
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('rejects the wrong mode, a non-Resale product and unknown identifiers', async () => {
    const byBrand = await fixture.addProduct(
      createProduct({
        name: 'By brand',
        categories: [ProductCategory.Resale],
        stockControl: ProductStockControl.ByBrand,
      }),
    )
    const ingredient = await fixture.addProduct(createProduct({ name: 'Ingredient' }))

    expect((await register(byBrand.id, pack)).status).toBe(400)
    expect((await register(ingredient.id, pack)).status).toBe(400)
    expect((await register(crypto.randomUUID(), pack)).status).toBe(404)
    expect((await register('not-a-uuid', pack)).status).toBe(400)
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('enforces authentication, Manager authorization and the tenant', async () => {
    const product = await addResale()

    expect((await register(product.id, pack, null)).status).toBe(401)
    expect(
      (await register(product.id, pack, operatorRequestAuthorization())).status,
    ).toBe(403)
    expect(
      (await register(product.id, pack, foreignManagerRequestAuthorization())).status,
    ).toBe(404)
    await expect(
      fixture.salePackagings.findManyByProductId(product.establishmentId, product.id),
    ).resolves.toEqual([])
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('no longer serves the Resale configuration route', async () => {
    const product = await addResale()

    const response = await request(fixture.app.getHttpServer())
      .put(`/products/${product.id}/resale-configuration`)
      .set('Cookie', managerRequestAuthorization())
      .send({ price: 10, isActive: true })

    expect(response.status).toBe(404)
    await expect(
      fixture.salePackagings.findManyByProductId(product.establishmentId, product.id),
    ).resolves.toEqual([])
  })
})
