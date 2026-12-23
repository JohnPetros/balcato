import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { Product } from '#mrp/domain/entities/product.ts'
import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'
import { ProductSalesConfigurationChangedEvent } from '#mrp/domain/events/product-sales-configuration-changed-event.ts'
import { ProductSalesConfigurationStrategy } from '#mrp/domain/strategies/product-sales-configuration-strategy.ts'
import type { ProductActor } from '#mrp/domain/structures/product-actor.ts'
import type { ProductPricingDetails } from '#mrp/domain/structures/product-pricing-details.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import { GetProductPricingUseCase } from '#mrp/use-cases/get-product-pricing-use-case.ts'
import { AuthorizationError, NotFoundError } from '#shared/domain/errors/index.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'

type Request = {
  readonly actor: ProductActor
  readonly productId: string
  readonly salePackagingId: string
}

export class RemoveSalePackagingUseCase
  implements UseCase<Request, ProductPricingDetails>
{
  private readonly salesConfiguration = new ProductSalesConfigurationStrategy()

  constructor(private readonly database: MrpDatabase) {}

  async execute(request: Request): Promise<ProductPricingDetails> {
    this.validateActor(request.actor)

    return this.database.run((scope) => this.remove(scope, request))
  }

  private async remove(
    scope: MrpDatabaseRepositories,
    request: Request,
  ): Promise<ProductPricingDetails> {
    const { establishmentId } = request.actor
    const product = await scope.productsRepository.findById(
      establishmentId,
      request.productId,
    )
    this.validateProduct(product, establishmentId)
    const salePackaging = await scope.salePackagingsRepository.findById(
      establishmentId,
      product.id,
      request.salePackagingId,
    )
    this.validateSalePackaging(salePackaging, establishmentId, product.id)

    await scope.salePackagingsRepository.remove(
      establishmentId,
      product.id,
      salePackaging.id,
    )

    const details = await GetProductPricingUseCase.buildDetails(
      scope,
      establishmentId,
      product,
    )
    await this.publishSalesConfiguration(scope, establishmentId, product.id)
    return details
  }

  private async publishSalesConfiguration(
    scope: MrpDatabaseRepositories,
    establishmentId: string,
    productId: string,
  ): Promise<void> {
    const sources =
      await scope.productSalesConfigurationSourcesRepository.findManyByProductIds(
        establishmentId,
        [productId],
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

  private validateActor(actor: ProductActor): void {
    if (actor.profile !== UserProfile.Manager) {
      throw new AuthorizationError('Somente gestores podem remover embalagens de venda.')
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

  private validateSalePackaging(
    salePackaging: SalePackaging | undefined,
    establishmentId: string,
    productId: string,
  ): asserts salePackaging is SalePackaging {
    if (
      !salePackaging ||
      salePackaging.establishmentId !== establishmentId ||
      salePackaging.productId !== productId
    ) {
      throw new NotFoundError('Embalagem de venda não encontrada.')
    }
  }
}
