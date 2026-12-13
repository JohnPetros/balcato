import type { FiscalEarlyAccessRequest } from '#billing/domain/entities/fiscal-early-access-request.ts'
import type { BillingDatabase } from '#billing/interfaces/billing-database.ts'
import { NotFoundError } from '#shared/domain/errors/index.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'

type Request = {
  establishmentId: string
}

export class GetFiscalEarlyAccessRequestUseCase
  implements UseCase<Request, FiscalEarlyAccessRequest>
{
  constructor(private readonly database: BillingDatabase) {}

  async execute({ establishmentId }: Request): Promise<FiscalEarlyAccessRequest> {
    const request = await this.database.run(({ fiscalEarlyAccessRequestsRepository }) =>
      fiscalEarlyAccessRequestsRepository.findByEstablishmentId(establishmentId),
    )

    if (!request) throw new NotFoundError('Solicitação não encontrada.')

    return request
  }
}
