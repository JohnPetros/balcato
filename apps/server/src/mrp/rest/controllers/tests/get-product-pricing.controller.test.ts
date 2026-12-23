import { ProductCategory, ProductStockControl } from '@balcato/core/mrp/domain/structures'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import { MrpModuleFixture } from '@/mrp/fixtures/mrp-module-fixture'

import {
  createProduct,
  createSalePackaging,
  foreignManagerRequestAuthorization,
  managerRequestAuthorization,
  operatorRequestAuthorization,
  prepareMrpFixture,
  resetMrpFixture,
} from './mrp-controller-test-helpers'

describe('Get Product Pricing Controller [GET /products/:productId/pricing]', () => {
  let fixture: MrpModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => ({ fixture, auth } = await prepareMrpFixture()))
  beforeEach(async () => resetMrpFixture(fixture, auth))
  afterAll(async () => fixture?.close())

  it('returns Portion sizes with numeric metrics and serialized dates', async () => {
    const product = await fixture.addProduct(
      createProduct({
        name: 'Pricing Portion',
        categories: [ProductCategory.Portion],
        currentUnitCost: 2.5,
      }),
    )
    await fixture.addProductSize({
      establishmentId: product.establishmentId,
      productId: product.id,
      name: 'Small',
      quantity: 0.5,
      price: 8.5,
      isActive: true,
    })

    const response = await request(fixture.app.getHttpServer())
      .get(`/products/${product.id}/pricing`)
      .set('Cookie', managerRequestAuthorization())

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({
      product: { id: product.id, name: product.name },
      mode: 'portion',
      salePackagingLists: [],
      accompanimentPrice: null,
      suggestedAccompanimentPrice: null,
    })
    expect(response.body.sizes[0]).toMatchObject({
      size: { name: 'Small', quantity: 0.5, price: 8.5, isActive: true },
      operatingCost: 1.25,
      profit: 7.25,
    })
    expect(response.body.sizes[0].size.createdAt).toEqual(expect.any(String))
  })

  it('returns Single and By-brand current projections without fallback rows', async () => {
    const single = await fixture.addProduct(
      createProduct({ name: 'Single Pricing', categories: [ProductCategory.Resale] }),
    )
    const pack = await fixture.addSalePackaging(
      createSalePackaging(single, {
        name: 'Pack com 6',
        quantity: 6,
        price: 60.5,
        isActive: false,
        position: 1,
      }),
    )
    const unit = await fixture.addSalePackaging(
      createSalePackaging(single, { price: 12 }),
    )
    const singleResponse = await request(fixture.app.getHttpServer())
      .get(`/products/${single.id}/pricing`)
      .set('Cookie', managerRequestAuthorization())

    expect(singleResponse.status).toBe(200)
    expect(singleResponse.body).toMatchObject({
      mode: 'resale-single',
      salePackagingLists: [
        {
          isPrimaryBrand: false,
          salePackagings: [
            {
              id: unit.id,
              name: 'Unidade',
              quantity: 1,
              price: 12,
              isActive: true,
              position: 0,
              createdAt: unit.createdAt.toISOString(),
            },
            {
              id: pack.id,
              name: 'Pack com 6',
              quantity: 6,
              price: 60.5,
              isActive: false,
              position: 1,
            },
          ],
        },
      ],
    })

    const byBrand = await fixture.addProduct(
      createProduct({
        name: 'Brand Pricing',
        categories: [ProductCategory.Resale],
        stockControl: ProductStockControl.ByBrand,
      }),
    )
    const brand = await fixture.addBrand({
      productId: byBrand.id,
      name: 'Brand One',
      packageQuantity: 2,
      packagePrice: 20,
      isPrimary: true,
    })
    const byBrandResponse = await request(fixture.app.getHttpServer())
      .get(`/products/${byBrand.id}/pricing`)
      .set('Cookie', managerRequestAuthorization())

    expect(byBrandResponse.status).toBe(200)
    expect(byBrandResponse.body).toMatchObject({
      mode: 'resale-by-brand',
      salePackagingLists: [
        {
          brand: { id: brand.id, name: 'Brand One', packageQuantity: 2 },
          isPrimaryBrand: true,
        },
      ],
    })
    expect(byBrandResponse.body.salePackagingLists[0].salePackagings).toEqual([])
  })

  it('returns saved and suggested Accompaniment prices without writing on read', async () => {
    const singleTarget = await fixture.addProduct(
      createProduct({
        name: 'Suggested Single Target',
        categories: [ProductCategory.Accompaniment, ProductCategory.Resale],
      }),
    )
    await fixture.addSalePackaging(
      createSalePackaging(singleTarget, { name: 'Pack com 6', quantity: 6, price: 60 }),
    )
    await fixture.addSalePackaging(
      createSalePackaging(singleTarget, { price: 9, isActive: false, position: 1 }),
    )
    await fixture.addSalePackaging(
      createSalePackaging(singleTarget, { name: 'Avulso', price: 12.5, position: 2 }),
    )
    const beforeRead = await fixture.products.findById(
      singleTarget.establishmentId,
      singleTarget.id,
    )

    const singleResponse = await request(fixture.app.getHttpServer())
      .get(`/products/${singleTarget.id}/pricing`)
      .set('Cookie', managerRequestAuthorization())

    expect(singleResponse.status).toBe(200)
    expect(singleResponse.body).toMatchObject({
      mode: 'resale-single',
      accompanimentPrice: null,
      suggestedAccompanimentPrice: 12.5,
    })
    await expect(
      fixture.products.findById(singleTarget.establishmentId, singleTarget.id),
    ).resolves.toMatchObject({ updatedAt: beforeRead?.updatedAt })

    const byBrandTarget = await fixture.addProduct(
      createProduct({
        name: 'Suggested Brand Target',
        categories: [ProductCategory.Accompaniment, ProductCategory.Resale],
        stockControl: ProductStockControl.ByBrand,
      }),
    )
    const brand = await fixture.addBrand({
      productId: byBrandTarget.id,
      name: 'Suggestion Brand',
      packageQuantity: 2,
      packagePrice: 16,
      isPrimary: true,
    })
    await fixture.addSalePackaging(
      createSalePackaging(byBrandTarget, { brandId: brand.id, price: 17.75 }),
    )
    const byBrandResponse = await request(fixture.app.getHttpServer())
      .get(`/products/${byBrandTarget.id}/pricing`)
      .set('Cookie', managerRequestAuthorization())

    expect(byBrandResponse.status).toBe(200)
    expect(byBrandResponse.body).toMatchObject({
      mode: 'resale-by-brand',
      accompanimentPrice: null,
      suggestedAccompanimentPrice: 17.75,
    })

    const withoutProposal = await fixture.addProduct(
      createProduct({
        name: 'No Proposal Target',
        categories: [ProductCategory.Accompaniment, ProductCategory.Resale],
      }),
    )
    await fixture.addSalePackaging(
      createSalePackaging(withoutProposal, { name: 'Pack com 6', quantity: 6 }),
    )
    const withoutProposalResponse = await request(fixture.app.getHttpServer())
      .get(`/products/${withoutProposal.id}/pricing`)
      .set('Cookie', managerRequestAuthorization())

    expect(withoutProposalResponse.body.suggestedAccompanimentPrice).toBeNull()

    const freeTarget = await fixture.addProduct(
      createProduct({
        name: 'Free Accompaniment',
        categories: [ProductCategory.Accompaniment],
        accompanimentPrice: 0,
      }),
    )
    const freeResponse = await request(fixture.app.getHttpServer())
      .get(`/products/${freeTarget.id}/pricing`)
      .set('Cookie', managerRequestAuthorization())

    expect(freeResponse.status).toBe(200)
    expect(freeResponse.body).toMatchObject({
      mode: 'accompaniment',
      accompanimentPrice: 0,
      suggestedAccompanimentPrice: null,
      sizes: [],
      salePackagingLists: [],
    })
    await expect(
      fixture.products.findById(freeTarget.establishmentId, freeTarget.id),
    ).resolves.toMatchObject({ accompanimentPrice: 0 })
  })

  it('enforces authentication, Manager authorization, and tenant-safe not-found behavior', async () => {
    const product = await fixture.addProduct(
      createProduct({ name: 'Protected Pricing', categories: [ProductCategory.Portion] }),
    )
    const foreignProduct = await fixture.addProduct(
      createProduct({
        establishmentId: '44000000-0000-0000-0000-000000000001',
        name: 'Foreign Pricing',
        categories: [ProductCategory.Portion],
      }),
    )
    const anonymous = await request(fixture.app.getHttpServer()).get(
      `/products/${product.id}/pricing`,
    )
    const operator = await request(fixture.app.getHttpServer())
      .get(`/products/${product.id}/pricing`)
      .set('Cookie', operatorRequestAuthorization())
    const foreign = await request(fixture.app.getHttpServer())
      .get(`/products/${product.id}/pricing`)
      .set('Cookie', foreignManagerRequestAuthorization())
    const operatorForeign = await request(fixture.app.getHttpServer())
      .get(`/products/${foreignProduct.id}/pricing`)
      .set('Cookie', operatorRequestAuthorization())
    const malformed = await request(fixture.app.getHttpServer())
      .get('/products/not-a-uuid/pricing')
      .set('Cookie', managerRequestAuthorization())

    expect(anonymous.status).toBe(401)
    expect(operator.status).toBe(200)
    expect(operator.body.product.id).toBe(product.id)
    expect(foreign.status).toBe(404)
    expect(operatorForeign.status).toBe(404)
    expect(malformed.status).toBe(400)
  })
})
