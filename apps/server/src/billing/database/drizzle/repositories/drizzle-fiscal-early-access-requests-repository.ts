import type {
  FiscalEarlyAccessRequest,
  FiscalEarlyAccessRequestCreate,
} from '@balcato/core/billing/domain/entities'
import type { FiscalEarlyAccessRequestsRepository } from '@balcato/core/billing/interfaces'
import { eq } from 'drizzle-orm'
import { Injectable } from '@nestjs/common'

import { DrizzleFiscalEarlyAccessRequestMapper } from '@/billing/database/drizzle/mappers/drizzle-fiscal-early-access-request-mapper'
import { fiscalEarlyAccessRequestModel } from '@/billing/database/drizzle/models/fiscal-early-access-request-model'
import { DrizzleRepository } from '@/shared/database/drizzle/drizzle-repository'

@Injectable()
export class DrizzleFiscalEarlyAccessRequestsRepository
  extends DrizzleRepository
  implements FiscalEarlyAccessRequestsRepository
{
  // Unique violations pass unchanged: a concurrent first request must never become
  // a ConflictError.
  async add(
    fiscalEarlyAccessRequest: FiscalEarlyAccessRequestCreate,
  ): Promise<FiscalEarlyAccessRequest> {
    const now = new Date()
    const [record] = await this.database
      .insert(fiscalEarlyAccessRequestModel)
      .values({
        id: crypto.randomUUID(),
        establishmentId: fiscalEarlyAccessRequest.establishmentId,
        requestedByUserId: fiscalEarlyAccessRequest.requestedByUserId,
        requestedByName: fiscalEarlyAccessRequest.requestedByName,
        nfceIssuance: fiscalEarlyAccessRequest.nfceIssuance,
        monthlySalesRange: fiscalEarlyAccessRequest.monthlySalesRange,
        whatsapp: fiscalEarlyAccessRequest.whatsapp ?? null,
        comment: fiscalEarlyAccessRequest.comment ?? null,
        accessStatus: fiscalEarlyAccessRequest.accessStatus,
        requestedAt: fiscalEarlyAccessRequest.requestedAt,
        createdAt: now,
        updatedAt: now,
      })
      .returning()

    return DrizzleFiscalEarlyAccessRequestMapper.toDomain(record)
  }

  async findByEstablishmentId(
    establishmentId: string,
  ): Promise<FiscalEarlyAccessRequest | undefined> {
    const [record] = await this.database
      .select()
      .from(fiscalEarlyAccessRequestModel)
      .where(eq(fiscalEarlyAccessRequestModel.establishmentId, establishmentId))
      .limit(1)

    return record ? DrizzleFiscalEarlyAccessRequestMapper.toDomain(record) : undefined
  }

  async removeAll(): Promise<void> {
    await this.database.delete(fiscalEarlyAccessRequestModel)
  }
}
