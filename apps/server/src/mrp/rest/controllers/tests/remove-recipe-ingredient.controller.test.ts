import { ProductCategory } from '@balcato/core/mrp/domain/structures'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import type { MrpModuleFixture } from '@/mrp/fixtures/mrp-module-fixture'

import {
  operatorRequestAuthorization,
  createProduct,
  managerRequestAuthorization,
  prepareMrpFixture,
  resetMrpFixture,
} from './mrp-controller-test-helpers'

describe('Remove Recipe Ingredient Controller [DELETE /products/:productId/recipe/ingredients/:lineId]', () => {
  let fixture: MrpModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => ({ fixture, auth } = await prepareMrpFixture()))
  beforeEach(async () => resetMrpFixture(fixture, auth))
  afterAll(async () => fixture?.close())

  it('removes only the line and retains the saved recipe yield', async () => {
    const product = await fixture.addProduct(
      createProduct({ categories: [ProductCategory.Manufacturable] }),
    )
    const ingredient = await fixture.addProduct(
      createProduct({ name: 'Milk', currentUnitCost: 1 }),
    )
    await fixture.balances.initialize(ingredient.id)
    await fixture.balances.add({ productId: ingredient.id }, 10)
    await request(fixture.app.getHttpServer())
      .put(`/products/${product.id}/recipe`)
      .set('Cookie', managerRequestAuthorization())
      .send({ yieldQuantity: 3 })
    const added = await request(fixture.app.getHttpServer())
      .post(`/products/${product.id}/recipe/ingredients`)
      .set('Cookie', managerRequestAuthorization())
      .send({ ingredientProductId: ingredient.id, quantity: 1 })
    const lineId = added.body.recipe.ingredients[0].id

    const removed = await request(fixture.app.getHttpServer())
      .delete(`/products/${product.id}/recipe/ingredients/${lineId}`)
      .set('Cookie', managerRequestAuthorization())

    expect(removed.status).toBe(204)
    const recipe = await request(fixture.app.getHttpServer())
      .get(`/products/${product.id}/recipe`)
      .set('Cookie', managerRequestAuthorization())
    expect(recipe.body.recipe).toMatchObject({ yieldQuantity: 3, ingredients: [] })
  })
  it('denies Operator access to this Manager-only route before controller execution', async () => {
    const response = await request(fixture.app.getHttpServer())
      .delete(
        '/products/00000000-0000-4000-8000-000000000001/recipe/ingredients/00000000-0000-4000-8000-000000000001',
      )
      .set('Cookie', operatorRequestAuthorization())

    expect(response.status).toBe(403)
  })
})
