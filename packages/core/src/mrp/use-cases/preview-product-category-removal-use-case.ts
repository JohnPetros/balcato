import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { Product } from '#mrp/domain/entities/product.ts'
import { ProductCategory } from '#mrp/domain/structures/product-category.ts'
import type { ProductActor } from '#mrp/domain/structures/product-actor.ts'
import type { ProductCategoryDependency } from '#mrp/domain/structures/product-category-dependency.ts'
import type { ProductCategoryRemovalImpact } from '#mrp/domain/structures/product-category-removal-impact.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from '#shared/domain/errors/index.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'

type Request = {
  readonly actor: ProductActor
  readonly productId: string
  readonly category: ProductCategory
}

export class PreviewProductCategoryRemovalUseCase
  implements UseCase<Request, ProductCategoryRemovalImpact>
{
  constructor(private readonly database: MrpDatabase) {}

  async execute(request: Request): Promise<ProductCategoryRemovalImpact> {
    this.validateActor(request.actor)
    this.validateCategory(request.category)

    return this.database.run(async (scope: MrpDatabaseRepositories) => {
      const { productsRepository } = scope
      const product = await productsRepository.findById(
        request.actor.establishmentId,
        request.productId,
      )
      this.validateProduct(product, request.actor.establishmentId)
      if (!product.categories.includes(request.category)) {
        throw new BadRequestError('A categoria não está atribuída ao produto.')
      }
      if (product.categories.length === 1) {
        throw new BadRequestError('O produto deve possuir pelo menos uma categoria.')
      }

      const dependencies = await this.findDependencies(
        scope,
        request.actor.establishmentId,
        product,
        request.category,
      )

      return {
        category: request.category,
        canRemove: dependencies.length === 0,
        dependencies,
      }
    })
  }

  private async findDependencies(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
    category: ProductCategory,
  ): Promise<readonly ProductCategoryDependency[]> {
    switch (category) {
      case ProductCategory.Ingredient:
        return this.findIngredientDependencies(scope, establishmentId, product)
      case ProductCategory.Manufacturable:
        return this.findManufacturableDependencies(scope, establishmentId, product)
      case ProductCategory.Portion:
        return this.findPortionDependencies(scope, establishmentId, product)
      case ProductCategory.Accompaniment:
        return this.findAccompanimentDependencies(scope, establishmentId, product)
      case ProductCategory.Resale:
        return this.findResaleDependencies(scope, establishmentId, product)
    }
  }

  private async findIngredientDependencies(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
  ): Promise<readonly ProductCategoryDependency[]> {
    const lines = await scope.recipeIngredientsRepository.findManyByIngredientProductId(
      establishmentId,
      product.id,
    )
    const dependencyByProductId = new Map<string, ProductCategoryDependency>()
    for (const line of lines) {
      const dependency = await this.findConsumingRecipeDependency(
        scope,
        establishmentId,
        line.recipeId,
      )
      if (dependency) dependencyByProductId.set(dependency.productId, dependency)
    }
    return this.sortDependencies([...dependencyByProductId.values()])
  }

  private async findConsumingRecipeDependency(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    recipeId: string,
  ): Promise<ProductCategoryDependency | undefined> {
    const recipe = await scope.recipesRepository.findById(establishmentId, recipeId)
    if (!recipe || recipe.establishmentId !== establishmentId) return undefined

    const consumingProduct = await scope.productsRepository.findById(
      establishmentId,
      recipe.productId,
    )
    if (!consumingProduct || consumingProduct.establishmentId !== establishmentId) {
      return undefined
    }

    return {
      kind: 'consuming-recipe',
      productId: consumingProduct.id,
      productName: consumingProduct.name,
    }
  }

  private async findManufacturableDependencies(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
  ): Promise<readonly ProductCategoryDependency[]> {
    const recipe = await scope.recipesRepository.findByProductId(
      establishmentId,
      product.id,
    )
    return recipe
      ? [{ kind: 'owned-recipe', productId: product.id, productName: product.name }]
      : []
  }

  private async findPortionDependencies(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
  ): Promise<readonly ProductCategoryDependency[]> {
    const [sizeCount, linkCount] = await Promise.all([
      scope.productSizesRepository.countByProductId(establishmentId, product.id),
      this.countIndividualLinks(scope, establishmentId, product),
    ])
    const dependencies: ProductCategoryDependency[] = []
    if (sizeCount > 0) {
      dependencies.push({
        kind: 'portion-size',
        productId: product.id,
        productName: product.name,
        sizeCount,
      })
    }
    if (linkCount > 0) {
      dependencies.push({
        kind: 'portion-accompaniment',
        productId: product.id,
        productName: product.name,
        linkCount,
      })
    }
    return this.sortDependencies(dependencies)
  }

  private async countIndividualLinks(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
  ): Promise<number> {
    const links = await scope.productAccompanimentsRepository.findManyByProductId(
      establishmentId,
      product.id,
    )
    return links.filter((link) => link.globalAccompanimentId === undefined).length
  }

  private async findAccompanimentDependencies(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
  ): Promise<readonly ProductCategoryDependency[]> {
    const links =
      await scope.productAccompanimentsRepository.findManyByAccompanimentProductId(
        establishmentId,
        product.id,
      )
    const dependencyByProductId = new Map<string, ProductCategoryDependency>()
    for (const link of links) {
      const portion = await scope.productsRepository.findById(
        establishmentId,
        link.productId,
      )
      if (!portion || portion.establishmentId !== establishmentId) continue
      dependencyByProductId.set(portion.id, {
        kind: 'accompaniment-user',
        productId: portion.id,
        productName: portion.name,
      })
    }
    return this.sortDependencies([...dependencyByProductId.values()])
  }

  private async findResaleDependencies(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
  ): Promise<readonly ProductCategoryDependency[]> {
    const salePackagingCount = await scope.salePackagingsRepository.countByProductId(
      establishmentId,
      product.id,
    )
    return salePackagingCount > 0
      ? [
          {
            kind: 'sale-packaging',
            productId: product.id,
            productName: product.name,
            salePackagingCount,
          },
        ]
      : []
  }

  private sortDependencies(
    dependencies: readonly ProductCategoryDependency[],
  ): readonly ProductCategoryDependency[] {
    return [...dependencies].sort(
      (left, right) =>
        this.normalizeForSort(left.productName).localeCompare(
          this.normalizeForSort(right.productName),
        ) || left.productId.localeCompare(right.productId),
    )
  }

  private normalizeForSort(value: string): string {
    return value.trim().toLocaleLowerCase()
  }

  private validateActor(actor: ProductActor): void {
    if (actor.profile !== UserProfile.Manager) {
      throw new AuthorizationError('Somente gestores podem alterar categorias.')
    }
  }

  private validateCategory(category: ProductCategory): void {
    if (!Object.values(ProductCategory).includes(category)) {
      throw new BadRequestError('A categoria do produto é inválida.')
    }
  }

  private validateProduct(
    product: Product | undefined,
    establishmentId: string,
  ): asserts product is Product {
    if (!product || product.establishmentId !== establishmentId) {
      throw new NotFoundError('Produto não encontrado.')
    }
  }
}
