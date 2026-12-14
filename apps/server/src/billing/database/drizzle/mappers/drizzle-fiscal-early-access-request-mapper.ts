import type { FiscalEarlyAccessRequest } from '@balcato/core/billing/domain/entities'

import type { DrizzleFiscalEarlyAccessRequest } from '@/billing/database/drizzle/types'

export class DrizzleFiscalEarlyAccessRequestMapper {
  static toDomain(record: DrizzleFiscalEarlyAccessRequest): FiscalEarlyAccessRequest {
    return {
      id: record.id,
      establishmentId: record.establishmentId,
      requestedByUserId: record.requestedByUserId,
      requestedByName: record.requestedByName,
      nfceIssuance: record.nfceIssuance,
      monthlySalesRange: record.monthlySalesRange,
      whatsapp: record.whatsapp ?? undefined,
      comment: record.comment ?? undefined,
      accessStatus: record.accessStatus,
      requestedAt: record.requestedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }
  }
}
