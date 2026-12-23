import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { Product } from '#mrp/domain/entities/product.ts'
import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'
import { ProductSalesConfigurationChangedEvent } from '#mrp/domain/events/product-sales-configuration-changed-event.ts'
import { ProductSalesConfigurationStrategy } from '#mrp/domain/strategies/product-sales-configuration-strategy.ts'
import {
  SALE_PACKAGING_VALIDATION_MESSAGES,
  SalePackagingValidationStrategy,
} from '#mrp/domain/strategies/sale-packaging-validation-strategy.ts'
import type { ProductActor } from '#mrp/domain/structures/product-actor.ts'
import {
  ProductCategory,
  type ProductPricingDetails,
  type SalePackagingUpdate,
  type UpdateSalePackagingInput,
} from '#mrp/domain/structures/index.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import { GetProductPricingUseCase } from '#mrp/use-cases/get-product-pricing-use-case.ts'
import {
  AuthorizationError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} from '#shared/domain/errors/index.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'

type Request = {
  readonly actor: ProductActor
  readonly productId: string
  readonly salePackagingId: string
  readonly input: UpdateSalePackagingInput
}

export class UpdateSalePackagingUseCase
  implements UseCase<Request, ProductPricingDetails>
{
  private readonly salePackagingValidation = new SalePackagingValidationStrategy()
  private readonly salesConfiguration = new ProductSalesConfigurationStrategy()

  constructor(private readonly database: MrpDatabase) {}

  async execute(request: Request): Promise<ProductPricingDetails> {
    this.validateActor(request.actor)

    return this.database.run((scope) => this.update(scope, request))
  }

  private async update(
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

    const changes = this.normalizeChanges(request.input)
    this.validateValues(salePackaging, changes)
    if (changes.name !== undefined) {
      await this.validateName(scope, salePackaging, changes.name)
    }
    await scope.salePackagingsRepository.replace(
      establishmentId,
      product.id,
      salePackaging.id,
      changes,
    )

    const details = await GetProductPricingUseCase.buildDetails(
      scope,
      establishmentId,
      product,
    )
    await this.publishSalesConfiguration(scope, establishmentId, product.id)
    return details
  }

  private normalizeChanges(input: UpdateSalePackagingInput): SalePackagingUpdate {
    return {
      ...input,
      ...(input.name === undefined ? {} : { name: input.name.trim() }),
    }
  }

  private async validateName(
    scope: MrpDatabaseRepositories,
    current: SalePackaging,
    name: string,
  ): Promise<void> {
    const salePackagings = await scope.salePackagingsRepository.findManyByProductAndBrand(
      current.establishmentId,
      current.productId,
      current.brandId,
    )
    const normalizedName = name.toLocaleLowerCase()
    if (
      salePackagings.some(
        (candidate) =>
          candidate.id !== current.id &&
          candidate.name.trim().toLocaleLowerCase() === normalizedName,
      )
    ) {
      throw new ConflictError('Já existe uma embalagem com este nome neste produto.')
    }
  }

  private validateValues(current: SalePackaging, changes: SalePackagingUpdate): void {
    const result = this.salePackagingValidation.execute({
      name: changes.name ?? current.name,
      quantity: changes.quantity ?? current.quantity,
      price: changes.price ?? current.price,
    })
    if (result !== 'valid') {
      throw new BadRequestError(SALE_PACKAGING_VALIDATION_MESSAGES[result])
    }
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
      throw new AuthorizationError('Somente gestores podem editar embalagens de venda.')
    }
  }

  private validateProduct(
    product: Product | undefined,
    establishmentId: string,
  ): asserts product is Product {
    if (!product || product.establishmentId !== establishmentId) {
      throw new NotFoundError('Produto não encontrado.')
    }
    if (!product.categories.includes(ProductCategory.Resale)) {
      throw new BadRequestError('O produto não é uma revenda.')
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
