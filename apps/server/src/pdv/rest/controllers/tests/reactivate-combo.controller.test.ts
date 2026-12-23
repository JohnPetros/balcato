import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import type { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import type { PdvModuleFixture } from '@/pdv/fixtures/pdv-module-fixture'
import {
  operatorRequestAuthorization,
  managerRequestAuthorization,
  preparePdvFixture,
  resetPdvFixture,
} from '@/pdv/fixtures/pdv-module-fixture'

import {
  addResaleComponents,
  comboCreate,
  expectedUpdatedAt,
} from './combo-controller-test-helpers'

describe('Reactivate Combo Controller [PATCH /discounts/:discountId/reactivate]', () => {
  let fixture: PdvModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => ({ fixture, auth } = await preparePdvFixture()))
  beforeEach(async () => resetPdvFixture(fixture, auth))
  afterAll(async () => fixture?.close())

  it('does not reactivate a Combo when current product facts are unavailable', async () => {
    const combo = await fixture.addCombo(comboCreate())

    const response = await request(fixture.app.getHttpServer())
      .patch(`/discounts/${combo.id}/reactivate`)
      .set('Cookie', managerRequestAuthorization())
      .send({ expectedUpdatedAt: expectedUpdatedAt(combo) })

    expect(response.status).toBe(400)
    expect(response.body.message).toContain('disponíveis')
    await expect(
      fixture.discounts.findById(combo.establishmentId, combo.id),
    ).resolves.toMatchObject({ status: 'inactive' })
  })

  it('asks for a packaging on a migrated Resale component before reactivating', async () => {
    const components = await addResaleComponents(fixture)
    const combo = await fixture.addCombo(
      comboCreate({
        components: components.map(({ salePackagingId: _removed, ...component }) => ({
          ...component,
        })),
      }),
    )
    const reactivate = (updatedAt: string) =>
      request(fixture.app.getHttpServer())
        .patch(`/discounts/${combo.id}/reactivate`)
        .set('Cookie', managerRequestAuthorization())
        .send({ expectedUpdatedAt: updatedAt })

    const orphan = await reactivate(expectedUpdatedAt(combo))
    const edited = await request(fixture.app.getHttpServer())
      .patch(`/discounts/${combo.id}`)
      .set('Cookie', managerRequestAuthorization())
      .send({
        name: combo.name,
        fixedPrice: 15,
        components,
        expectedUpdatedAt: expectedUpdatedAt(combo),
      })
    const reactivated = await reactivate(edited.body.combo?.updatedAt)

    expect(orphan.status).toBe(400)
    expect(orphan.body.message).toContain('embalagem de venda')
    expect(edited.status).toBe(200)
    expect(reactivated.status).toBe(200)
    await expect(
      fixture.discounts.findById(combo.establishmentId, combo.id),
    ).resolves.toMatchObject({ status: 'active', components })
  })

  it('rejects an invalid lifecycle version without changing persistence', async () => {
    const combo = await fixture.addCombo(comboCreate())
    const response = await request(fixture.app.getHttpServer())
      .patch(`/discounts/${combo.id}/reactivate`)
      .set('Cookie', managerRequestAuthorization())
      .send({ expectedUpdatedAt: 'not-a-date' })

    expect(response.status).toBe(422)
    await expect(
      fixture.discounts.findById(combo.establishmentId, combo.id),
    ).resolves.toMatchObject({ status: 'inactive' })
  })
  it('denies Operator access to this Manager-only route before controller execution', async () => {
    const response = await request(fixture.app.getHttpServer())
      .patch('/discounts/00000000-0000-4000-8000-000000000001/reactivate')
      .set('Cookie', operatorRequestAuthorization())

    expect(response.status).toBe(403)
  })
})
