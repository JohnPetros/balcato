import type { Product } from '@balcato/core/mrp/domain/entities'
import { ProductCategory } from '@balcato/core/mrp/domain/structures'
import type { DiscountsRepository } from '@balcato/core/pdv/interfaces'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import type { MrpModuleFixture } from '@/mrp/fixtures/mrp-module-fixture'
import { PDV_REPOSITORIES } from '@/pdv/constants'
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

describe('Remove Sale Packaging Controller [DELETE /products/:productId/sale-packagings/:salePackagingId]', () => {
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

  function remove(
    productId: string,
    salePackagingId: string,
    authorization: string | null = managerRequestAuthorization(),
  ) {
    const call = request(fixture.app.getHttpServer()).delete(
      `/products/${productId}/sale-packagings/${salePackagingId}`,
    )
    if (authorization) call.set('Cookie', authorization)
    return call
  }

  function findStored(product: Product) {
    return fixture.salePackagings.findManyByProductId(product.establishmentId, product.id)
  }

  it('removes the packaging, publishes without it and leaves Combos untouched', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))
    const pack = await fixture.addSalePackaging(
      createSalePackaging(product, { name: 'Pack', quantity: 6, position: 1 }),
    )
    const discounts = fixture.get<DiscountsRepository>(PDV_REPOSITORIES.discounts)
    const combo = await discounts.add({
      establishmentId: product.establishmentId,
      name: 'Combo Pack',
      status: 'active',
      fixedPrice: 30,
      components: [
        { kind: 'resale', productId: product.id, salePackagingId: pack.id, quantity: 1 },
      ],
    })

    const response = await remove(product.id, pack.id)

    expect(response.status).toBe(200)
    expect(response.body.salePackagingLists[0].salePackagings).toMatchObject([
      { id: unit.id },
    ])
    await expect(findStored(product)).resolves.toEqual([unit])
    const payloads = await findSalesConfigurationPayloads(fixture)
    expect(payloads).toHaveLength(1)
    expect(payloads[0]?.configuration?.salePackagings).toMatchObject([
      { salePackagingId: unit.id },
    ])
    await expect(
      discounts.findManyByProductId(product.establishmentId, product.id),
    ).resolves.toMatchObject([{ id: combo.id, status: 'active' }])
  })

  it('removes the last packaging and publishes an empty list', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))

    const response = await remove(product.id, unit.id)

    expect(response.status).toBe(200)
    expect(response.body.salePackagingLists[0].salePackagings).toEqual([])
    await expect(findStored(product)).resolves.toEqual([])
    const [payload] = await findSalesConfigurationPayloads(fixture)
    expect(payload?.configuration?.salePackagings).toEqual([])
  })

  it('returns not found for packagings outside the product and rejects malformed ids', async () => {
    const product = await addResale()
    const other = await addResale('Other')
    const otherPackaging = await fixture.addSalePackaging(createSalePackaging(other))

    expect((await remove(product.id, crypto.randomUUID())).status).toBe(404)
    expect((await remove(product.id, otherPackaging.id)).status).toBe(404)
    expect((await remove(crypto.randomUUID(), otherPackaging.id)).status).toBe(404)
    expect((await remove(product.id, 'not-a-uuid')).status).toBe(400)
    await expect(findStored(other)).resolves.toEqual([otherPackaging])
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('enforces authentication, Manager authorization and the tenant', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))

    expect((await remove(product.id, unit.id, null)).status).toBe(401)
    expect(
      (await remove(product.id, unit.id, operatorRequestAuthorization())).status,
    ).toBe(403)
    expect(
      (await remove(product.id, unit.id, foreignManagerRequestAuthorization())).status,
    ).toBe(404)
    await expect(findStored(product)).resolves.toEqual([unit])
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })
})
