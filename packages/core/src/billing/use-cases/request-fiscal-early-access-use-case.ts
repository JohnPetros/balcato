import type { FiscalEarlyAccessRequest } from '#billing/domain/entities/fiscal-early-access-request.ts'
import { FiscalEarlyAccessRequestedEvent } from '#billing/domain/events/fiscal-early-access-requested-event.ts'
import { BillingAccessStrategy } from '#billing/domain/strategies/billing-access-strategy.ts'
import type { FiscalMonthlySalesRange } from '#billing/domain/structures/fiscal-monthly-sales-range.ts'
import type { FiscalNfceIssuance } from '#billing/domain/structures/fiscal-nfce-issuance.ts'
import type {
  BillingDatabase,
  BillingDatabaseRepositories,
} from '#billing/interfaces/billing-database.ts'
import type { DatetimeProvider } from '#shared/interfaces/datetime-provider.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'

type Request = {
  establishmentId: string
  establishmentName: string
  userId: string
  userName: string
  userEmail: string
  nfceIssuance: FiscalNfceIssuance
  monthlySalesRange: FiscalMonthlySalesRange
  whatsapp?: string
  comment?: string
}

type Response = {
  request: FiscalEarlyAccessRequest
  created: boolean
}

export class RequestFiscalEarlyAccessUseCase implements UseCase<Request, Response> {
  private readonly billingAccess = new BillingAccessStrategy()

  constructor(
    private readonly database: BillingDatabase,
    private readonly datetimeProvider: DatetimeProvider,
  ) {}

  async execute(input: Request): Promise<Response> {
    return this.database.run(async (repositories) => {
      // Reading before inserting lets a concurrent first request fail serialization and
      // be retried into this branch.
      const existing =
        await repositories.fiscalEarlyAccessRequestsRepository.findByEstablishmentId(
          input.establishmentId,
        )

      if (existing) return { request: existing, created: false }

      return { request: await this.register(repositories, input), created: true }
    })
  }

  private async register(
    repositories: BillingDatabaseRepositories,
    input: Request,
  ): Promise<FiscalEarlyAccessRequest> {
    const subscription = await repositories.subscriptionsRepository.findByEstablishmentId(
      input.establishmentId,
    )
    const now = this.datetimeProvider.now()
    const request = await repositories.fiscalEarlyAccessRequestsRepository.add({
      establishmentId: input.establishmentId,
      requestedByUserId: input.userId,
      requestedByName: input.userName,
      nfceIssuance: input.nfceIssuance,
      monthlySalesRange: input.monthlySalesRange,
      whatsapp: input.whatsapp,
      comment: input.comment,
      accessStatus: this.billingAccess.execute({ subscription, now }).status,
      requestedAt: now,
    })

    await repositories.eventsRepository.add(this.createEvent(request, input))

    return request
  }

  private createEvent(
    request: FiscalEarlyAccessRequest,
    { establishmentName, userEmail }: Request,
  ): FiscalEarlyAccessRequestedEvent {
    return new FiscalEarlyAccessRequestedEvent({
      requestId: request.id,
      establishmentId: request.establishmentId,
      establishmentName,
      requestedByUserId: request.requestedByUserId,
      requestedByName: request.requestedByName,
      requestedByEmail: userEmail,
      nfceIssuance: request.nfceIssuance,
      monthlySalesRange: request.monthlySalesRange,
      whatsapp: request.whatsapp,
      comment: request.comment,
      accessStatus: request.accessStatus,
      requestedAt: request.requestedAt,
    })
  }
}
