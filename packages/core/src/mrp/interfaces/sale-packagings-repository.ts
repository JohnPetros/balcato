import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'
import type { SalePackagingCreate } from '#mrp/domain/structures/sale-packaging-create.ts'
import type { SalePackagingUpdate } from '#mrp/domain/structures/sale-packaging-update.ts'

/** Lists are ordered by position, then creation time, then id. */
export interface SalePackagingsRepository {
  add(input: SalePackagingCreate): Promise<SalePackaging>
  addMany(inputs: readonly SalePackagingCreate[]): Promise<readonly SalePackaging[]>
  findById(
    establishmentId: string,
    productId: string,
    salePackagingId: string,
  ): Promise<SalePackaging | undefined>
  findManyByProductId(
    establishmentId: string,
    productId: string,
  ): Promise<readonly SalePackaging[]>
  /** Without a brand, returns the unbranded list of a Single-stock product. */
  findManyByProductAndBrand(
    establishmentId: string,
    productId: string,
    brandId?: string,
  ): Promise<readonly SalePackaging[]>
  countByProductId(establishmentId: string, productId: string): Promise<number>
  replace(
    establishmentId: string,
    productId: string,
    salePackagingId: string,
    changes: SalePackagingUpdate,
  ): Promise<SalePackaging>
  remove(
    establishmentId: string,
    productId: string,
    salePackagingId: string,
  ): Promise<void>
  removeByProductId(establishmentId: string, productId: string): Promise<void>
  removeAll(): Promise<void>
  findMaxPosition(
    establishmentId: string,
    productId: string,
    brandId?: string,
  ): Promise<number | undefined>
}
