import { ProductCategory } from '@balcato/core/mrp/domain/structures'
import type { DiscountsRepository } from '@balcato/core/pdv/interfaces'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import { MrpModuleFixture } from '@/mrp/fixtures/mrp-module-fixture'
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
  sortById,
} from './mrp-controller-test-helpers'

describe('Get Sale Packaging Removal Impact Controller [GET /products/:productId/sale-packagings/:salePackagingId/removal-impact]', () => {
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

  function readImpact(
    productId: string,
    salePackagingId: string,
    authorization: string | null = managerRequestAuthorization(),
  ) {
    const call = request(fixture.app.getHttpServer()).get(
      `/products/${productId}/sale-packagings/${salePackagingId}/removal-impact`,
    )
    if (authorization) call.set('Cookie', authorization)
    return call
  }

  it('lists the establishment Combos that require the packaging, active or not', async () => {
    const product = await addResale()
    const pack = await fixture.addSalePackaging(
      createSalePackaging(product, { name: 'Pack com 6', quantity: 6 }),
    )
    const unit = await fixture.addSalePackaging(
      createSalePackaging(product, { position: 1 }),
    )
    const combo = (
      name: string,
      salePackagingId: string | undefined,
      overrides: {
        status?: 'active' | 'inactive'
        establishmentId?: string
      } = {},
    ) => ({
      establishmentId: product.establishmentId,
      name,
      status: 'active' as const,
      fixedPrice: 30,
      components: [
        {
          kind: 'resale' as const,
          productId: product.id,
          quantity: 1,
          ...(salePackagingId ? { salePackagingId } : {}),
        },
      ],
      ...overrides,
    })
    const discounts = fixture.get<DiscountsRepository>(PDV_REPOSITORIES.discounts)
    const active = await discounts.add(combo('Active pack', pack.id))
    const inactive = await discounts.add(
      combo('Inactive pack', pack.id, { status: 'inactive' }),
    )
    await discounts.add(combo('Other packaging', unit.id))
    await discounts.add(combo('No packaging', undefined))
    await discounts.add(
      combo('Foreign', pack.id, {
        establishmentId: MrpModuleFixture.accounts.foreignEstablishmentId,
      }),
    )

    const response = await readImpact(product.id, pack.id)

    expect(response.status).toBe(200)
    expect(response.body.salePackagingName).toBe('Pack com 6')
    expect(
      sortById(
        (response.body.combos as Array<{ discountId: string }>).map((entry) => ({
          ...entry,
          id: entry.discountId,
        })),
      ),
    ).toEqual(
      sortById([
        { id: active.id, discountId: active.id, name: 'Active pack', status: 'active' },
        {
          id: inactive.id,
          discountId: inactive.id,
          name: 'Inactive pack',
          status: 'inactive',
        },
      ]),
    )
  })

  it('returns no Combo and writes nothing when none requires the packaging', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))

    const response = await readImpact(product.id, unit.id)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ salePackagingName: 'Unidade', combos: [] })
    await expect(
      fixture.salePackagings.findManyByProductId(product.establishmentId, product.id),
    ).resolves.toEqual([unit])
    await expect(findSalesConfigurationPayloads(fixture)).resolves.toEqual([])
  })

  it('returns not found for packagings outside the product and rejects malformed ids', async () => {
    const product = await addResale()
    const other = await addResale('Other')
    const otherPackaging = await fixture.addSalePackaging(createSalePackaging(other))

    expect((await readImpact(product.id, crypto.randomUUID())).status).toBe(404)
    expect((await readImpact(product.id, otherPackaging.id)).status).toBe(404)
    expect((await readImpact(crypto.randomUUID(), otherPackaging.id)).status).toBe(404)
    expect((await readImpact(product.id, 'not-a-uuid')).status).toBe(400)
  })

  it('enforces authentication, Manager authorization and the tenant', async () => {
    const product = await addResale()
    const unit = await fixture.addSalePackaging(createSalePackaging(product))

    expect((await readImpact(product.id, unit.id, null)).status).toBe(401)
    expect(
      (await readImpact(product.id, unit.id, operatorRequestAuthorization())).status,
    ).toBe(403)
    expect(
      (await readImpact(product.id, unit.id, foreignManagerRequestAuthorization()))
        .status,
    ).toBe(404)
  })
})
