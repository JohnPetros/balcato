import type { SalePackaging } from '@balcato/core/mrp/domain/entities'

import type { DrizzleSalePackaging } from '@/mrp/database/drizzle/types'

export class DrizzleSalePackagingMapper {
  static toDomain(record: DrizzleSalePackaging): SalePackaging {
    return {
      id: record.id,
      establishmentId: record.establishmentId,
      productId: record.productId,
      brandId: record.brandId ?? undefined,
      name: record.name,
      quantity: Number(record.quantity),
      price: Number(record.price),
      isActive: record.isActive,
      position: record.position,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }
  }
}
