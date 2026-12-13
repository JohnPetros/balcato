import type { FiscalEarlyAccessRequest } from '#billing/domain/entities/fiscal-early-access-request.ts'
import type { FiscalEarlyAccessRequestCreate } from '#billing/domain/entities/fiscal-early-access-request-create.ts'

export interface FiscalEarlyAccessRequestsRepository {
  add(
    fiscalEarlyAccessRequest: FiscalEarlyAccessRequestCreate,
  ): Promise<FiscalEarlyAccessRequest>
  findByEstablishmentId(
    establishmentId: string,
  ): Promise<FiscalEarlyAccessRequest | undefined>
  removeAll(): Promise<void>
}
