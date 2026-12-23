import type { SalePackaging } from '@balcato/core/mrp/domain/entities'
import type {
  SalePackagingCreate,
  SalePackagingUpdate,
} from '@balcato/core/mrp/domain/structures'
import { ConflictError } from '@balcato/core/shared/domain/errors'
import type { SalePackagingsRepository } from '@balcato/core/mrp/interfaces'
import { and, asc, count, eq, isNull, max } from 'drizzle-orm'
import { Injectable } from '@nestjs/common'

import { DrizzleRepository } from '@/shared/database/drizzle/drizzle-repository'
import { DrizzleSalePackagingMapper } from '@/mrp/database/drizzle/mappers/drizzle-sale-packaging-mapper'
import { salePackagingModel } from '@/mrp/database/drizzle/models/sale-packaging-model'
import { toNumericValue } from '@/mrp/database/drizzle/helpers'

@Injectable()
export class DrizzleSalePackagingsRepository
  extends DrizzleRepository
  implements SalePackagingsRepository
{
  async add(input: SalePackagingCreate): Promise<SalePackaging> {
    const [salePackaging] = await this.addMany([input])
    return salePackaging
  }

  async addMany(
    inputs: readonly SalePackagingCreate[],
  ): Promise<readonly SalePackaging[]> {
    if (inputs.length === 0) return []

    try {
      const now = new Date()
      const records = await this.database
        .insert(salePackagingModel)
        .values(inputs.map((input) => this.toCreateRow(input, now)))
        .returning()
      return records.map(DrizzleSalePackagingMapper.toDomain)
    } catch (error) {
      throw this.toConflictError(error)
    }
  }

  async findById(
    establishmentId: string,
    productId: string,
    salePackagingId: string,
  ): Promise<SalePackaging | undefined> {
    const [record] = await this.database
      .select()
      .from(salePackagingModel)
      .where(this.identityFilter(establishmentId, productId, salePackagingId))
      .limit(1)
    return record ? DrizzleSalePackagingMapper.toDomain(record) : undefined
  }

  async findManyByProductId(
    establishmentId: string,
    productId: string,
  ): Promise<readonly SalePackaging[]> {
    const records = await this.database
      .select()
      .from(salePackagingModel)
      .where(this.productFilter(establishmentId, productId))
      .orderBy(
        asc(salePackagingModel.position),
        asc(salePackagingModel.createdAt),
        asc(salePackagingModel.id),
      )
    return records.map(DrizzleSalePackagingMapper.toDomain)
  }

  async findManyByProductAndBrand(
    establishmentId: string,
    productId: string,
    brandId?: string,
  ): Promise<readonly SalePackaging[]> {
    const records = await this.database
      .select()
      .from(salePackagingModel)
      .where(this.listFilter(establishmentId, productId, brandId))
      .orderBy(
        asc(salePackagingModel.position),
        asc(salePackagingModel.createdAt),
        asc(salePackagingModel.id),
      )
    return records.map(DrizzleSalePackagingMapper.toDomain)
  }

  async countByProductId(establishmentId: string, productId: string): Promise<number> {
    const [record] = await this.database
      .select({ count: count() })
      .from(salePackagingModel)
      .where(this.productFilter(establishmentId, productId))
    return Number(record?.count ?? 0)
  }

  async replace(
    establishmentId: string,
    productId: string,
    salePackagingId: string,
    changes: SalePackagingUpdate,
  ): Promise<SalePackaging> {
    try {
      const [record] = await this.database
        .update(salePackagingModel)
        .set({
          name: changes.name,
          quantity: toNumericValue(changes.quantity),
          price: toNumericValue(changes.price),
          isActive: changes.isActive,
          updatedAt: new Date(),
        })
        .where(this.identityFilter(establishmentId, productId, salePackagingId))
        .returning()
      if (!record)
        throw new ConflictError('A operação no banco de dados entrou em conflito.')
      return DrizzleSalePackagingMapper.toDomain(record)
    } catch (error) {
      throw this.toConflictError(error)
    }
  }

  async remove(
    establishmentId: string,
    productId: string,
    salePackagingId: string,
  ): Promise<void> {
    try {
      const records = await this.database
        .delete(salePackagingModel)
        .where(this.identityFilter(establishmentId, productId, salePackagingId))
        .returning({ id: salePackagingModel.id })
      if (!records.length)
        throw new ConflictError('A operação no banco de dados entrou em conflito.')
    } catch (error) {
      throw this.toConflictError(error)
    }
  }

  async removeByProductId(establishmentId: string, productId: string): Promise<void> {
    try {
      await this.database
        .delete(salePackagingModel)
        .where(this.productFilter(establishmentId, productId))
    } catch (error) {
      throw this.toConflictError(error)
    }
  }

  async removeAll(): Promise<void> {
    await this.database.delete(salePackagingModel)
  }

  async findMaxPosition(
    establishmentId: string,
    productId: string,
    brandId?: string,
  ): Promise<number | undefined> {
    const [record] = await this.database
      .select({ position: max(salePackagingModel.position) })
      .from(salePackagingModel)
      .where(this.listFilter(establishmentId, productId, brandId))
    return record?.position ?? undefined
  }

  private toCreateRow(input: SalePackagingCreate, now: Date) {
    return {
      id: crypto.randomUUID(),
      establishmentId: input.establishmentId,
      productId: input.productId,
      brandId: input.brandId ?? null,
      name: input.name,
      quantity: String(input.quantity),
      price: String(input.price),
      isActive: input.isActive,
      position: input.position,
      createdAt: now,
      updatedAt: now,
    }
  }

  private productFilter(establishmentId: string, productId: string) {
    return and(
      eq(salePackagingModel.establishmentId, establishmentId),
      eq(salePackagingModel.productId, productId),
    )
  }

  /** A list is the unbranded one or the one of a single brand. */
  private listFilter(establishmentId: string, productId: string, brandId?: string) {
    return and(
      this.productFilter(establishmentId, productId),
      brandId
        ? eq(salePackagingModel.brandId, brandId)
        : isNull(salePackagingModel.brandId),
    )
  }

  private identityFilter(
    establishmentId: string,
    productId: string,
    salePackagingId: string,
  ) {
    return and(
      this.productFilter(establishmentId, productId),
      eq(salePackagingModel.id, salePackagingId),
    )
  }

  private toConflictError(error: unknown): unknown {
    if (error instanceof ConflictError) return error
    if (this.isIntegrityConstraintError(error)) {
      return new ConflictError('A operação no banco de dados entrou em conflito.')
    }
    return error
  }

  private isIntegrityConstraintError(error: unknown): boolean {
    let currentError: unknown = error
    while (currentError && typeof currentError === 'object') {
      if (
        'code' in currentError &&
        (currentError.code === '23505' ||
          currentError.code === '23503' ||
          currentError.code === '23514')
      ) {
        return true
      }
      if (!('cause' in currentError)) return false
      currentError = currentError.cause
    }
    return false
  }
}
