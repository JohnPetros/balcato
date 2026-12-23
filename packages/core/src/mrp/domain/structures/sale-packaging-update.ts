import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'

export type SalePackagingUpdate = Partial<
  Pick<SalePackaging, 'name' | 'quantity' | 'price' | 'isActive'>
>
