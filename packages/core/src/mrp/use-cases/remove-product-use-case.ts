import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { Product } from '#mrp/domain/entities/product.ts'
import type { ProductActor } from '#mrp/domain/structures/product-actor.ts'
import type { ProductRemovalImpact } from '#mrp/domain/structures/product-removal-impact.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import { ProductSalesConfigurationChangedEvent } from '#mrp/domain/events/product-sales-configuration-changed-event.ts'
import { ProductSalesConfigurationStrategy } from '#mrp/domain/strategies/product-sales-configuration-strategy.ts'
import { AuthorizationError, NotFoundError } from '#shared/domain/errors/index.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'

type Request = {
  readonly actor: ProductActor
  readonly productId: string
}

export class RemoveProductUseCase implements UseCase<Request, void> {
  private readonly salesConfiguration = new ProductSalesConfigurationStrategy()

  constructor(private readonly database: MrpDatabase) {}

  async execute(request: Request): Promise<void> {
    this.validateActor(request.actor)

    await this.database.run(async (scope: MrpDatabaseRepositories) => {
      const product = await scope.productsRepository.findByIdForUpdate(
        request.actor.establishmentId,
        request.productId,
      )
      if (!product || product.establishmentId !== request.actor.establishmentId) {
        throw new NotFoundError('Produto não encontrado.')
      }

      await this.readImpact(scope, request.actor.establishmentId, product)

      const inverseOwnerIds = await this.findInverseOwnerIds(
        scope,
        request.actor.establishmentId,
        product,
      )

      const [brands, sizes, recipe] = await Promise.all([
        scope.brandsRepository.findManyByProductId(
          request.actor.establishmentId,
          product.id,
        ),
        scope.productSizesRepository.findManyByProductId(
          request.actor.establishmentId,
          product.id,
        ),
        scope.recipesRepository.findByProductId(
          request.actor.establishmentId,
          product.id,
        ),
      ])

      await scope.productAccompanimentsRepository.removeByProductId(
        request.actor.establishmentId,
        product.id,
      )
      await scope.productAccompanimentsRepository.removeByAccompanimentProductId(
        request.actor.establishmentId,
        product.id,
      )
      const global =
        await scope.globalAccompanimentsRepository.findByAccompanimentProductId(
          request.actor.establishmentId,
          product.id,
        )
      if (global) {
        await scope.globalAccompanimentsRepository.remove(
          request.actor.establishmentId,
          global.id,
        )
      }
      await scope.recipeIngredientsRepository.removeByIngredientProductId(
        request.actor.establishmentId,
        product.id,
      )
      await scope.salePackagingsRepository.removeByProductId(
        request.actor.establishmentId,
        product.id,
      )

      for (const size of sizes) {
        await scope.productSizesRepository.remove(
          request.actor.establishmentId,
          product.id,
          size.id,
        )
      }
      if (recipe) {
        await scope.recipesRepository.remove(request.actor.establishmentId, recipe.id)
      }
      for (const brand of brands) {
        await scope.brandsRepository.remove(
          request.actor.establishmentId,
          product.id,
          brand.id,
        )
      }

      await scope.productsRepository.remove(request.actor.establishmentId, product.id)
      await this.publishSalesConfigurations(
        scope,
        request.actor.establishmentId,
        inverseOwnerIds,
      )
      await scope.eventsRepository.add(
        new ProductSalesConfigurationChangedEvent({
          establishmentId: request.actor.establishmentId,
          productId: request.productId,
          state: 'deleted',
          configuration: null,
        }),
      )
    })
  }

  private async findInverseOwnerIds(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
  ): Promise<readonly string[]> {
    const links =
      await scope.productAccompanimentsRepository.findManyByAccompanimentProductId(
        establishmentId,
        product.id,
      )
    const ownerIds = links
      .filter(
        (link) =>
          link.establishmentId === establishmentId && link.productId !== product.id,
      )
      .map((link) => link.productId)
    return [...new Set(ownerIds)]
  }

  private async publishSalesConfigurations(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    productIds: readonly string[],
  ): Promise<void> {
    const sources =
      await scope.productSalesConfigurationSourcesRepository.findManyByProductIds(
        establishmentId,
        productIds,
      )
    const configurations = this.salesConfiguration.execute({ establishmentId, sources })
    for (const configuration of configurations) {
      await scope.eventsRepository.add(
        new ProductSalesConfigurationChangedEvent({
          establishmentId,
          productId: configuration.productId,
          state: 'available',
          configuration,
        }),
      )
    }
  }

  private async readImpact(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    product: Product,
  ): Promise<ProductRemovalImpact> {
    const [
      brands,
      balances,
      ownedRecipe,
      sizes,
      salePackagings,
      ownedAccompanimentLinks,
      consumingRecipeLinks,
      inverseAccompanimentLinks,
      stockTransactions,
      productions,
    ] = await Promise.all([
      scope.brandsRepository.countByProductId(establishmentId, product.id),
      scope.stockBalancesRepository.countByProductId(establishmentId, product.id),
      scope.recipesRepository.countByProductId(establishmentId, product.id),
      scope.productSizesRepository.countByProductId(establishmentId, product.id),
      scope.salePackagingsRepository.countByProductId(establishmentId, product.id),
      scope.productAccompanimentsRepository.countByProductId(establishmentId, product.id),
      scope.recipeIngredientsRepository.countByIngredientProductId(
        establishmentId,
        product.id,
      ),
      scope.productAccompanimentsRepository.countByAccompanimentProductId(
        establishmentId,
        product.id,
      ),
      scope.stockTransactionsRepository.countByProductId(establishmentId, product.id),
      scope.productionsRepository.countByProductId(establishmentId, product.id),
    ])

    return {
      productName: product.name,
      removable: {
        brands,
        balances,
        ownedRecipe,
        sizes,
        salePackagings,
        ownedAccompanimentLinks,
        consumingRecipeLinks,
        inverseAccompanimentLinks,
      },
      retainedHistory: { stockTransactions, productions, orders: 0 },
    }
  }

  private validateActor(actor: ProductActor): void {
    if (actor.profile !== UserProfile.Manager) {
      throw new AuthorizationError('Somente gestores podem remover produtos.')
    }
  }
}
