import type { Recipe } from '@balcato/core/mrp/domain/entities'
import type { RecipeCreate, RecipeUpdate } from '@balcato/core/mrp/domain/structures'
import { ConflictError } from '@balcato/core/shared/domain/errors'
import type { RecipesRepository } from '@balcato/core/mrp/interfaces'
import { and, count, eq } from 'drizzle-orm'
import { Injectable } from '@nestjs/common'

import { DrizzleRepository } from '@/shared/database/drizzle/drizzle-repository'

import { DrizzleRecipeMapper } from '../mappers/drizzle-recipe-mapper'
import { recipeModel } from '../models/recipe-model'

@Injectable()
export class DrizzleRecipesRepository
  extends DrizzleRepository
  implements RecipesRepository
{
  async add(input: RecipeCreate): Promise<Recipe> {
    const now = new Date()
    const [record] = await this.database
      .insert(recipeModel)
      .values({
        id: crypto.randomUUID(),
        establishmentId: input.establishmentId,
        productId: input.productId,
        yieldQuantity: String(input.yieldQuantity),
        createdAt: now,
        updatedAt: now,
      })
      .returning()
    return DrizzleRecipeMapper.toDomain(record)
  }

  async findById(establishmentId: string, recipeId: string): Promise<Recipe | undefined> {
    const [record] = await this.database
      .select()
      .from(recipeModel)
      .where(
        and(
          eq(recipeModel.establishmentId, establishmentId),
          eq(recipeModel.id, recipeId),
        ),
      )
      .limit(1)
    return record ? DrizzleRecipeMapper.toDomain(record) : undefined
  }

  async findByProductId(
    establishmentId: string,
    productId: string,
  ): Promise<Recipe | undefined> {
    const [record] = await this.database
      .select()
      .from(recipeModel)
      .where(
        and(
          eq(recipeModel.establishmentId, establishmentId),
          eq(recipeModel.productId, productId),
        ),
      )
      .limit(1)
    return record ? DrizzleRecipeMapper.toDomain(record) : undefined
  }

  async countByProductId(establishmentId: string, productId: string): Promise<number> {
    const [record] = await this.database
      .select({ count: count() })
      .from(recipeModel)
      .where(
        and(
          eq(recipeModel.establishmentId, establishmentId),
          eq(recipeModel.productId, productId),
        ),
      )
    return Number(record?.count ?? 0)
  }

  async replaceYieldQuantity(
    establishmentId: string,
    productId: string,
    yieldQuantity: number,
  ): Promise<void> {
    const records = await this.database
      .update(recipeModel)
      .set({ yieldQuantity: String(yieldQuantity), updatedAt: new Date() })
      .where(
        and(
          eq(recipeModel.establishmentId, establishmentId),
          eq(recipeModel.productId, productId),
        ),
      )
      .returning({ id: recipeModel.id })
    if (records.length !== 1)
      throw new ConflictError('A operação no banco de dados entrou em conflito.')
  }

  async replace(
    establishmentId: string,
    recipeId: string,
    changes: RecipeUpdate,
  ): Promise<Recipe> {
    const [record] = await this.database
      .update(recipeModel)
      .set({
        yieldQuantity:
          changes.yieldQuantity === undefined ? undefined : String(changes.yieldQuantity),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(recipeModel.establishmentId, establishmentId),
          eq(recipeModel.id, recipeId),
        ),
      )
      .returning()
    return DrizzleRecipeMapper.toDomain(record)
  }

  async remove(establishmentId: string, recipeId: string): Promise<void> {
    const records = await this.database
      .delete(recipeModel)
      .where(
        and(
          eq(recipeModel.establishmentId, establishmentId),
          eq(recipeModel.id, recipeId),
        ),
      )
      .returning({ id: recipeModel.id })
    if (!records.length)
      throw new ConflictError('A operação no banco de dados entrou em conflito.')
  }

  async removeAll(): Promise<void> {
    await this.database.delete(recipeModel)
  }
}
