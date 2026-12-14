import { beforeEach, describe, expect, it } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'
import {
  FiscalEarlyAccessRequestFaker,
  SubscriptionFaker,
} from '#billing/domain/entities/fakers/index.ts'
import { FiscalEarlyAccessRequestedEvent } from '#billing/domain/events/fiscal-early-access-requested-event.ts'
import type {
  BillingDatabase,
  BillingDatabaseRepositories,
} from '#billing/interfaces/billing-database.ts'
import type { FiscalEarlyAccessRequestsRepository } from '#billing/interfaces/fiscal-early-access-requests-repository.ts'
import type { SubscriptionsRepository } from '#billing/interfaces/subscriptions-repository.ts'
import { RequestFiscalEarlyAccessUseCase } from '#billing/use-cases/request-fiscal-early-access-use-case.ts'
import type { DatetimeProvider } from '#shared/interfaces/datetime-provider.ts'
import type { EventsRepository } from '#shared/interfaces/events-repository.ts'

const NOW = new Date('2026-06-20T17:32:00.000Z')
const input = {
  establishmentId: 'establishment-id',
  establishmentName: 'Gelato do Bairro',
  userId: 'manager-id',
  userName: 'Carlo Mendes',
  userEmail: 'carlo@gelatodobairro.com.br',
  nfceIssuance: 'other-system' as const,
  monthlySalesRange: '501-to-1000' as const,
  whatsapp: '11987654321',
  comment: 'Quero emitir no balcão.',
}
const storedValues = {
  establishmentId: 'establishment-id',
  requestedByUserId: 'manager-id',
  requestedByName: 'Carlo Mendes',
  nfceIssuance: 'other-system' as const,
  monthlySalesRange: '501-to-1000' as const,
  whatsapp: '11987654321',
  comment: 'Quero emitir no balcão.',
  requestedAt: NOW,
}

describe('Request Fiscal Early Access Use Case', () => {
  let database: MockProxy<BillingDatabase>
  let requests: MockProxy<FiscalEarlyAccessRequestsRepository>
  let subscriptions: MockProxy<SubscriptionsRepository>
  let events: MockProxy<Pick<EventsRepository, 'add'>>
  let datetimeProvider: MockProxy<DatetimeProvider>
  let useCase: RequestFiscalEarlyAccessUseCase

  beforeEach(() => {
    database = mock<BillingDatabase>()
    requests = mock<FiscalEarlyAccessRequestsRepository>()
    subscriptions = mock<SubscriptionsRepository>()
    events = mock<Pick<EventsRepository, 'add'>>()
    datetimeProvider = mock<DatetimeProvider>()
    datetimeProvider.now.mockReturnValue(NOW)
    database.run.mockImplementation((operation) =>
      operation({
        fiscalEarlyAccessRequestsRepository: requests,
        subscriptionsRepository: subscriptions,
        eventsRepository: events,
      } as unknown as BillingDatabaseRepositories),
    )
    requests.add.mockImplementation(async (create) =>
      FiscalEarlyAccessRequestFaker.fake({ ...create, id: 'request-id' }),
    )
    subscriptions.findByEstablishmentId.mockResolvedValue(
      SubscriptionFaker.fake({
        establishmentId: 'establishment-id',
        status: 'trial',
        trialEndsAt: new Date('2026-07-01T00:00:00.000Z'),
      }),
    )
    useCase = new RequestFiscalEarlyAccessUseCase(database, datetimeProvider)
  })

  it('stores the first request of the shop and reports it as created', async () => {
    const result = await useCase.execute(input)

    expect(result.created).toBe(true)
    expect(result.request).toMatchObject({
      id: 'request-id',
      ...storedValues,
      accessStatus: 'trial',
    })
    expect(requests.findByEstablishmentId).toHaveBeenCalledExactlyOnceWith(
      'establishment-id',
    )
    expect(subscriptions.findByEstablishmentId).toHaveBeenCalledExactlyOnceWith(
      'establishment-id',
    )
    expect(requests.add).toHaveBeenCalledExactlyOnceWith({
      ...storedValues,
      accessStatus: 'trial',
    })
    expect(database.run).toHaveBeenCalledOnce()
  })

  it('adds one event with the snapshot of the new request', async () => {
    await useCase.execute(input)

    expect(events.add).toHaveBeenCalledExactlyOnceWith(
      new FiscalEarlyAccessRequestedEvent({
        requestId: 'request-id',
        ...storedValues,
        establishmentName: 'Gelato do Bairro',
        requestedByEmail: 'carlo@gelatodobairro.com.br',
        accessStatus: 'trial',
      }),
    )
    expect(events.add.mock.calls[0]?.[0].name).toBe(
      'billing/fiscal-early-access.requested',
    )
  })

  it('fails when the event cannot be written', async () => {
    const failure = new Error('outbox unavailable')
    events.add.mockRejectedValue(failure)

    await expect(useCase.execute(input)).rejects.toBe(failure)
  })

  it('returns the existing request without storing or announcing another one', async () => {
    const existing = FiscalEarlyAccessRequestFaker.fake({
      establishmentId: 'establishment-id',
      requestedByName: 'Ana Souza',
    })
    requests.findByEstablishmentId.mockResolvedValue(existing)

    const result = await useCase.execute(input)

    expect(result).toEqual({ request: existing, created: false })
    expect(requests.add).not.toHaveBeenCalled()
    expect(events.add).not.toHaveBeenCalled()
  })

  it.each([
    {
      accessStatus: 'blocked',
      subscription: SubscriptionFaker.fake({
        status: 'trial',
        trialEndsAt: new Date('2026-06-01T00:00:00.000Z'),
      }),
    },
    { accessStatus: 'pending', subscription: undefined },
    {
      accessStatus: 'cancellation-scheduled',
      subscription: SubscriptionFaker.fake({
        status: 'cancellation-scheduled',
        cancellationScheduledAt: new Date('2026-07-16T03:00:00.000Z'),
      }),
    },
  ])(
    'stores the effective access state $accessStatus at the time of the request',
    async ({ accessStatus, subscription }) => {
      subscriptions.findByEstablishmentId.mockResolvedValue(subscription)

      const result = await useCase.execute(input)

      expect(result.created).toBe(true)
      expect(result.request.accessStatus).toBe(accessStatus)
    },
  )
})
