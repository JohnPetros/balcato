import { fiscalEarlyAccessRequestResponseSchema } from '@balcato/validation'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { BillingModuleFixture } from '@/billing/fixtures/billing-module-fixture'
import { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'

describe('Get Fiscal Early Access Request Controller [GET /subscriptions/fiscal-early-access-request]', () => {
  const accounts = BillingModuleFixture.accounts
  let fixture: BillingModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => {
    auth = new BetterAuthFixture()
    fixture = await BillingModuleFixture.register(auth)
  })

  beforeEach(async () => fixture.reset(auth))
  afterAll(async () => fixture?.close())

  function getRequest(sessionToken: string = accounts.managerToken) {
    return request(fixture.app.getHttpServer())
      .get('/subscriptions/fiscal-early-access-request')
      .set('Cookie', auth.cookieFor(sessionToken))
  }

  it('returns only the date and sender of the request', async () => {
    const stored = await fixture.seedFiscalEarlyAccessRequest({
      requestedByName: 'Carlo Mendes',
      whatsapp: '11987654321',
      comment: 'Preciso emitir NFC-e.',
    })

    const response = await getRequest()

    expect(response.status).toBe(200)
    expect(response.body).toStrictEqual({
      id: stored.id,
      requestedAt: stored.requestedAt.toISOString(),
      requestedByName: 'Carlo Mendes',
    })
    expect(() =>
      fiscalEarlyAccessRequestResponseSchema.parse(response.body),
    ).not.toThrow()
  })

  it('answers not found when only another shop has a request', async () => {
    await fixture.seedFiscalEarlyAccessRequest({
      establishmentId: accounts.foreignEstablishmentId,
      requestedByUserId: accounts.foreignManagerId,
    })

    const response = await getRequest()

    expect(response.status).toBe(404)
    expect(response.body.message).toBe('Solicitação não encontrada.')
  })

  it('refuses an Operator', async () => {
    await fixture.seedFiscalEarlyAccessRequest()

    const response = await getRequest(accounts.operatorToken)

    expect(response.status).toBe(403)
  })

  it('refuses an anonymous request', async () => {
    const response = await request(fixture.app.getHttpServer()).get(
      '/subscriptions/fiscal-early-access-request',
    )

    expect(response.status).toBe(401)
  })
})
