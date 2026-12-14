import { SubscriptionStatus } from '@balcato/core/billing/domain/structures'
import type { UsersRepository } from '@balcato/core/identity/interfaces'
import { fiscalEarlyAccessRequestResponseSchema } from '@balcato/validation'
import request from 'supertest'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { DrizzleFiscalEarlyAccessRequestsRepository } from '@/billing/database/drizzle/repositories'
import { BillingModuleFixture } from '@/billing/fixtures/billing-module-fixture'
import { IDENTITY_REPOSITORIES } from '@/identity/constants'
import { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'

const NOW = new Date('2026-06-20T17:32:00.000Z')
const REQUESTED_EVENT = 'billing/fiscal-early-access.requested'
const ANSWERS = { nfceIssuance: 'manual', monthlySalesRange: '501-to-1000' } as const

describe('Request Fiscal Early Access Controller [POST /subscriptions/fiscal-early-access-request]', () => {
  const accounts = BillingModuleFixture.accounts
  let fixture: BillingModuleFixture
  let auth: BetterAuthFixture

  beforeAll(async () => {
    auth = new BetterAuthFixture()
    fixture = await BillingModuleFixture.register(auth)
  })

  beforeEach(async () => {
    vi.restoreAllMocks()
    vi.spyOn(fixture.datetimeProvider, 'now').mockReturnValue(NOW)
    await fixture.reset(auth)
    await fixture
      .get<UsersRepository>(IDENTITY_REPOSITORIES.users)
      .replace(accounts.establishmentId, accounts.managerId, { name: 'Carlo Mendes' })
  })
  afterEach(async () => fixture.restoreEventWrites())
  afterAll(async () => fixture?.close())

  function send(body: object = ANSWERS, sessionToken: string = accounts.managerToken) {
    return request(fixture.app.getHttpServer())
      .post('/subscriptions/fiscal-early-access-request')
      .set('Cookie', auth.cookieFor(sessionToken))
      .send(body)
  }

  function seedTrialShop() {
    return fixture.seedSubscription({
      status: SubscriptionStatus.Trial,
      trialStartedAt: new Date('2026-06-15T00:00:00.000Z'),
      trialEndsAt: new Date('2026-06-29T00:00:00.000Z'),
    })
  }

  async function expectNothingRecorded() {
    expect(await fixture.findFiscalEarlyAccessRequestRows()).toHaveLength(0)
    expect(await fixture.findOutboxEvents(REQUESTED_EVENT)).toHaveLength(0)
  }

  // Holds the first two reads until both happened, so both transactions find no
  // request before either one inserts.
  function forceConcurrentFirstReads() {
    const findByEstablishmentId =
      DrizzleFiscalEarlyAccessRequestsRepository.prototype.findByEstablishmentId
    let readsCount = 0
    let release = () => {}
    const bothRead = new Promise<void>((resolve) => {
      release = resolve
    })

    return vi
      .spyOn(
        DrizzleFiscalEarlyAccessRequestsRepository.prototype,
        'findByEstablishmentId',
      )
      .mockImplementation(async function (
        this: DrizzleFiscalEarlyAccessRequestsRepository,
        establishmentId,
      ) {
        const found = await findByEstablishmentId.call(this, establishmentId)
        readsCount += 1
        if (readsCount === 2) release()
        if (readsCount <= 2) await bothRead

        return found
      })
  }

  it('records the answers with the sender and leaves the subscription unchanged', async () => {
    const subscription = await seedTrialShop()

    const response = await send({
      ...ANSWERS,
      whatsapp: '(11) 98765-4321',
      comment: '  Preciso emitir NFC-e.  ',
      establishmentId: accounts.foreignEstablishmentId,
    })

    const rows = await fixture.findFiscalEarlyAccessRequestRows()
    expect(response.status).toBe(201)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      establishmentId: accounts.establishmentId,
      requestedByUserId: accounts.managerId,
      requestedByName: 'Carlo Mendes',
      nfceIssuance: 'manual',
      monthlySalesRange: '501-to-1000',
      whatsapp: '11987654321',
      comment: 'Preciso emitir NFC-e.',
      accessStatus: 'trial',
      requestedAt: NOW,
    })
    expect(response.body).toStrictEqual({
      id: rows[0]?.id,
      requestedAt: NOW.toISOString(),
      requestedByName: 'Carlo Mendes',
    })
    expect(() =>
      fiscalEarlyAccessRequestResponseSchema.parse(response.body),
    ).not.toThrow()
    expect(
      await fixture.subscriptions.findByEstablishmentId(accounts.establishmentId),
    ).toStrictEqual(subscription)
  })

  it('records one outbox event with the snapshot of the request', async () => {
    await seedTrialShop()

    const response = await send({ ...ANSWERS, whatsapp: '', comment: '   ' })

    const events = await fixture.findOutboxEvents(REQUESTED_EVENT)
    expect(events).toHaveLength(1)
    expect(events[0]?.payload).toStrictEqual({
      requestId: response.body.id,
      establishmentId: accounts.establishmentId,
      establishmentName: 'Balcato Centro',
      requestedByUserId: accounts.managerId,
      requestedByName: 'Carlo Mendes',
      requestedByEmail: 'billing.manager@example.com',
      nfceIssuance: 'manual',
      monthlySalesRange: '501-to-1000',
      accessStatus: 'trial',
      requestedAt: NOW.toISOString(),
    })
  })

  it('accepts a blocked shop and stores its access status', async () => {
    await fixture.seedSubscription({ status: SubscriptionStatus.Blocked })

    const response = await send()

    expect(response.status).toBe(201)
    expect(await fixture.findFiscalEarlyAccessRequestRows()).toMatchObject([
      { accessStatus: 'blocked' },
    ])
  })

  it('returns the existing request without changing it or adding an event', async () => {
    const first = await send()
    const rows = await fixture.findFiscalEarlyAccessRequestRows()

    const response = await send({
      nfceIssuance: 'unsure',
      monthlySalesRange: 'over-3000',
      comment: 'Outra resposta',
    })

    expect(response.status).toBe(200)
    expect(response.body).toStrictEqual(first.body)
    expect(await fixture.findFiscalEarlyAccessRequestRows()).toStrictEqual(rows)
    expect(await fixture.findOutboxEvents(REQUESTED_EVENT)).toHaveLength(1)
  })

  it('keeps one request and one event for two concurrent first requests', async () => {
    const reads = forceConcurrentFirstReads()

    const responses = await Promise.all([send(), send()])

    expect(responses.map((response) => response.status).sort()).toStrictEqual([200, 201])
    expect(responses[0]?.body).toStrictEqual(responses[1]?.body)
    expect(reads.mock.calls.length).toBeGreaterThanOrEqual(3)
    expect(await fixture.findFiscalEarlyAccessRequestRows()).toHaveLength(1)
    expect(await fixture.findOutboxEvents(REQUESTED_EVENT)).toHaveLength(1)
  })

  it.each([
    ['without the NFC-e answer', { monthlySalesRange: 'up-to-500' }],
    ['without the sales range', { nfceIssuance: 'manual' }],
    ['with an unknown NFC-e answer', { ...ANSWERS, nfceIssuance: 'other' }],
    ['with an unknown sales range', { ...ANSWERS, monthlySalesRange: '0' }],
    ['with an incomplete phone', { ...ANSWERS, whatsapp: '98765-4321' }],
    ['with a comment over 500 characters', { ...ANSWERS, comment: 'a'.repeat(501) }],
  ])('rejects a request %s', async (_case, body) => {
    const response = await send(body)

    expect(response.status).toBe(422)
    await expectNothingRecorded()
  })

  it('refuses an Operator', async () => {
    const response = await send(ANSWERS, accounts.operatorToken)

    expect(response.status).toBe(403)
    await expectNothingRecorded()
  })

  it('refuses an anonymous request', async () => {
    const response = await request(fixture.app.getHttpServer())
      .post('/subscriptions/fiscal-early-access-request')
      .send(ANSWERS)

    expect(response.status).toBe(401)
    await expectNothingRecorded()
  })

  it("never touches another shop's request", async () => {
    const foreign = await fixture.seedFiscalEarlyAccessRequest({
      establishmentId: accounts.foreignEstablishmentId,
      requestedByUserId: accounts.foreignManagerId,
    })

    const response = await send()

    expect(response.status).toBe(201)
    expect(response.body.id).not.toBe(foreign.id)
    expect(
      await fixture.fiscalEarlyAccessRequests.findByEstablishmentId(
        accounts.foreignEstablishmentId,
      ),
    ).toStrictEqual(foreign)
  })

  it('stores no request when its event cannot be recorded', async () => {
    await fixture.failEventWrites()

    const response = await send()

    expect(response.status).toBe(500)
    await expectNothingRecorded()
  })
})
