import type { Establishment } from '@balcato/core/identity/domain/entities'

import {
  toEstablishmentTimezone,
  type DrizzleEstablishment,
} from '@/identity/database/drizzle/types/entities'

export class DrizzleEstablishmentMapper {
  static toDomain(record: DrizzleEstablishment): Establishment {
    return {
      id: record.id,
      name: record.name,
      status: record.status,
      timeZone: toEstablishmentTimezone(record.timeZone),
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      activatedAt: record.activatedAt ?? undefined,
    }
  }
}
