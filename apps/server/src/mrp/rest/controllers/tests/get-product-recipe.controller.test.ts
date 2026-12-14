import { ProductCategory } from '@balcato/core/mrp/domain/structures'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import type { MrpModuleFixture } from '@/mrp/fixtures/mrp-module-fixture'

import {
  createProduct,
  foreignManagerRequestAuthorization,
  managerRequestAuthorization,
  operatorRequestAuthorization,
  prepareMrpFixture,
  resetMrpFixture,
} from './mrp-controller-test-helpers'

describe('Get Product Recipe Controller [GET /products/:productId/recipe]', () => {
  let fixture: MrpModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => ({ fixture, auth } = await prepareMrpFixture()))
  beforeEach(async () => resetMrpFixture(fixture, auth))
  afterAll(async () => fixture?.close())

  it('returns a nullable recipe without writing and preserves tenant/profile boundaries', async () => {
    const product = await fixture.addProduct(
      createProduct({ categories: [ProductCategory.Manufacturable] }),
    )
    const foreignProduct = await fixture.addProduct(
      createProduct({
        establishmentId: '44000000-0000-0000-0000-000000000001',
        categories: [ProductCategory.Manufacturable],
      }),
    )

    const response = await request(fixture.app.getHttpServer())
      .get(`/products/${product.id}/recipe`)
      .set('Cookie', managerRequestAuthorization())

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ product: { id: product.id }, recipe: null })
    const operator = await request(fixture.app.getHttpServer())
      .get(`/products/${product.id}/recipe`)
      .set('Cookie', operatorRequestAuthorization())
    expect(operator.status).toBe(200)
    expect(operator.body).toMatchObject({ product: { id: product.id }, recipe: null })
    expect(
      await request(fixture.app.getHttpServer())
        .get(`/products/${foreignProduct.id}/recipe`)
        .set('Cookie', operatorRequestAuthorization()),
    ).toMatchObject({ status: 404 })
    expect(
      (
        await request(fixture.app.getHttpServer())
          .get(`/products/${product.id}/recipe`)
          .set('Cookie', foreignManagerRequestAuthorization())
      ).status,
    ).toBe(404)
  })
})
