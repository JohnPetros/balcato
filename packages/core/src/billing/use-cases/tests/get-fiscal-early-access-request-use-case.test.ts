import { beforeEach, describe, expect, it } from 'vitest'
import { mock, type MockProxy } from 'vitest-mock-extended'
import { FiscalEarlyAccessRequestFaker } from '#billing/domain/entities/fakers/index.ts'
import type {
  BillingDatabase,
  BillingDatabaseRepositories,
} from '#billing/interfaces/billing-database.ts'
import type { FiscalEarlyAccessRequestsRepository } from '#billing/interfaces/fiscal-early-access-requests-repository.ts'
import { GetFiscalEarlyAccessRequestUseCase } from '#billing/use-cases/get-fiscal-early-access-request-use-case.ts'
import { NotFoundError } from '#shared/domain/errors/index.ts'

describe('Get Fiscal Early Access Request Use Case', () => {
  let database: MockProxy<BillingDatabase>
  let requests: MockProxy<FiscalEarlyAccessRequestsRepository>
  let useCase: GetFiscalEarlyAccessRequestUseCase

  beforeEach(() => {
    database = mock<BillingDatabase>()
    requests = mock<FiscalEarlyAccessRequestsRepository>()
    database.run.mockImplementation((operation) =>
      operation({
        fiscalEarlyAccessRequestsRepository: requests,
      } as unknown as BillingDatabaseRepositories),
    )
    useCase = new GetFiscalEarlyAccessRequestUseCase(database)
  })

  it('returns the early access request of the shop', async () => {
    const request = FiscalEarlyAccessRequestFaker.fake({
      establishmentId: 'establishment-id',
    })
    requests.findByEstablishmentId.mockResolvedValue(request)

    await expect(useCase.execute({ establishmentId: 'establishment-id' })).resolves.toBe(
      request,
    )

    expect(requests.findByEstablishmentId).toHaveBeenCalledExactlyOnceWith(
      'establishment-id',
    )
  })

  it('fails with a not found error when the shop has no request', async () => {
    requests.findByEstablishmentId.mockResolvedValue(undefined)

    const failure = await useCase
      .execute({ establishmentId: 'establishment-id' })
      .catch((error) => error)

    expect(failure).toBeInstanceOf(NotFoundError)
    expect(failure.message).toBe('Solicitação não encontrada.')
  })
})
