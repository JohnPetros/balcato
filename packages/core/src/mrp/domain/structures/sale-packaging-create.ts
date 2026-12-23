import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'

export type SalePackagingCreate = Omit<SalePackaging, 'id' | 'createdAt' | 'updatedAt'>
