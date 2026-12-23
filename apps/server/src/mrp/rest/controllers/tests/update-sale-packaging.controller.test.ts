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

describe('Update Sale Packaging Controller [PATCH /products/:productId/sale-packagings/:salePackagingId]', () => {
  let fixture: MrpModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => ({ fixture, auth } = await prepareMrpFixture()))
  beforeEach(async () => resetMrpFixture(fixture, auth))
  afterAll(async () => fixture?.close())

  function addResale(name = 'Paçoca') {
    return fixture.addProduct(
      createProduct({ name, categories: [ProductCategory.Resale] }),
    )
  }

  function update(
    productId: string,
    salePackagingId: string,
    body: unknown,
    authorization: string | null = managerRequestAuthorization(),
  ) {
    const call = request(fixture.app.getHttpServer()).patch(
      `/products/${productId}/sale-packagings/${salePackagingId}`,
    )
    if (authorization) call.set('Cookie', authorization)
    return call.send(body as object)
  }

  function findOne(product: Product, salePackagingId: string) {
    return fixture.salePackagings.findById(
      product.establishmentId,
      product.id,
      salePackagingId,
    )
  }

  it('edits name, quantity and price in place and publishes the new values', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))
    const pack = await fixture.addSalePackaging(
      createSalePackaging(product, { name: 'Pack', quantity: 6, position: 1 }),
    )
    const changes = { name: 'Caixa', quantity: 12.5, price: 99.9 }

    const response = await update(product.id, pack.id, { ...changes, name: ' Caixa ' })

    expect(response.status).toBe(200)
    expect(response.body.salePackagingLists[0].salePackagings).toMatchObject([
      { id: unit.id, name: 'Unidade', position: 0 },
      { id: pack.id, ...changes, isActive: true, position: 1 },
    ])
    await expect(findOne(product, pack.id)).resolves.toMatchObject({
      ...changes,
      isActive: true,
      position: 1,
    })
    const payloads = await findSalesConfigurationPayloads(fixture)
    expect(payloads).toHaveLength(1)
    expect(payloads[0]?.configuration?.salePackagings?.[1]).toEqual({
      salePackagingId: pack.id,
      ...changes,
      isActive: true,
    })
  })

  it('deactivates the last active packaging and keeps every value', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))

    const response = await update(product.id, unit.id, { isActive: false })

    expect(response.status).toBe(200)
    await expect(findOne(product, unit.id)).resolves.toMatchObject({
      name: 'Unidade',
      quantity: 1,
      price: 10,
      isActive: false,
    })
    const [payload] = await findSalesConfigurationPayloads(fixture)
    expect(payload?.configuration?.salePackagings).toMatchObject([
      { salePackagingId: unit.id, isActive: false },
    ])
  })

  it('keeps names unique inside one brand list only', async () => {
    const product = await fixture.addProduct(
      createProduct({
        categories: [ProductCategory.Resale],
        stockControl: ProductStockControl.ByBrand,
      }),
    )
    const first = await fixture.addBrand({
      productId: product.id,
      name: 'First',
      packageQuantity: 1,
      packagePrice: 10,
      isPrimary: true,
    })
    const second = await fixture.addBrand({
      productId: product.id,
      name: 'Second',
      packageQuantity: 1,
      packagePrice: 10,
      isPrimary: false,
    })
    await fixture.addSalePackaging(
      createSalePackaging(product, { brandId: first.id, name: 'Unidade' }),
    )
    const pack = await fixture.addSalePackaging(
      createSalePackaging(product, { brandId: first.id, name: 'Pack', position: 1 }),
    )
    const otherBrand = await fixture.addSalePackaging(
      createSalePackaging(product, { brandId: second.id, name: 'Outro' }),
    )

    const repeated = await update(product.id, pack.id, { name: ' UNIDADE ' })
    const ownName = await update(product.id, pack.id, { name: 'PACK' })
    const acrossBrands = await update(product.id, otherBrand.id, { name: 'Unidade' })

    expect(repeated.status).toBe(409)
    expect(ownName.status).toBe(200)
    expect(acrossBrands.status).toBe(200)
    await expect(findOne(product, pack.id)).resolves.toMatchObject({ name: 'PACK' })
    await expect(findOne(product, otherBrand.id)).resolves.toMatchObject({
      name: 'Unidade',
    })
  })

  it.each([
    ['no field', {}],
    ['a zero quantity', { quantity: 0 }],
    ['a quantity with four decimals', { quantity: 1.2345 }],
    ['a negative price', { price: -1 }],
    ['a price with three decimals', { price: 1.234 }],
    ['an empty name', { name: ' ' }],
    ['an unknown key', { price: 2, position: 3 }],
  ])('rejects %s as malformed without changing anything', async (_name, body) => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))

    const response = await update(product.id, unit.id, body)

    expect(response.status).toBe(422)
    await expect(findOne(product, unit.id)).resolves.toEqual(unit)
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('returns not found for packagings outside the product and rejects malformed ids', async () => {
    const product = await addResale()
    const other = await addResale('Other')
    const otherPackaging = await fixture.addSalePackaging(createSalePackaging(other))
    const body = { price: 1 }

    expect((await update(product.id, crypto.randomUUID(), body)).status).toBe(404)
    expect((await update(product.id, otherPackaging.id, body)).status).toBe(404)
    expect((await update(crypto.randomUUID(), otherPackaging.id, body)).status).toBe(404)
    expect((await update(product.id, 'not-a-uuid', body)).status).toBe(400)
    await expect(findOne(other, otherPackaging.id)).resolves.toEqual(otherPackaging)
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('enforces authentication, Manager authorization and the tenant', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))
    const body = { price: 1 }

    expect((await update(product.id, unit.id, body, null)).status).toBe(401)
    expect(
      (await update(product.id, unit.id, body, operatorRequestAuthorization())).status,
    ).toBe(403)
    expect(
      (await update(product.id, unit.id, body, foreignManagerRequestAuthorization()))
        .status,
    ).toBe(404)
    await expect(findOne(product, unit.id)).resolves.toEqual(unit)
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })
})
