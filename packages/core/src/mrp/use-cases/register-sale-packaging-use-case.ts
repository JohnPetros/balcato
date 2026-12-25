import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { Product } from '#mrp/domain/entities/product.ts'
import { ProductSalesConfigurationChangedEvent } from '#mrp/domain/events/product-sales-configuration-changed-event.ts'
import { ProductSalesConfigurationStrategy } from '#mrp/domain/strategies/product-sales-configuration-strategy.ts'
import {
  SALE_PACKAGING_VALIDATION_MESSAGES,
  SalePackagingValidationStrategy,
} from '#mrp/domain/strategies/sale-packaging-validation-strategy.ts'
import type { ProductActor } from '#mrp/domain/structures/product-actor.ts'
import {
  ProductCategory,
  ProductStockControl,
  type ProductPricingDetails,
  type SalePackagingInput,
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
  readonly brandId?: string
  readonly input: SalePackagingInput
}

export class RegisterSalePackagingUseCase
  implements UseCase<Request, ProductPricingDetails>
{
  private readonly salePackagingValidation = new SalePackagingValidationStrategy()
  private readonly salesConfiguration = new ProductSalesConfigurationStrategy()

  constructor(private readonly database: MrpDatabase) {}

  async execute(request: Request): Promise<ProductPricingDetails> {
    this.validateActor(request.actor)
    this.validateInput(request.input)

    return this.database.run((scope) => this.register(scope, request))
  }

  private async register(
    scope: MrpDatabaseRepositories,
    request: Request,
  ): Promise<ProductPricingDetails> {
    const { establishmentId } = request.actor
    // The product lock serializes position allocation inside its lists.
    const product = await scope.productsRepository.findByIdForUpdate(
      establishmentId,
      request.productId,
    )
    this.validateProduct(product, establishmentId)
    await this.validateList(scope, product, request.brandId)
    const name = request.input.name.trim()
    await this.validateName(scope, request, name)

    const maxPosition = await scope.salePackagingsRepository.findMaxPosition(
      establishmentId,
      product.id,
      request.brandId,
    )
    await scope.salePackagingsRepository.add({
      establishmentId,
      productId: product.id,
      ...(request.brandId === undefined ? {} : { brandId: request.brandId }),
      name,
      quantity: request.input.quantity,
      price: request.input.price,
      isActive: true,
      position: maxPosition === undefined ? 0 : maxPosition + 1,
    })

    const details = await GetProductPricingUseCase.buildDetails(
      scope,
      establishmentId,
      product,
    )
    await this.publishSalesConfiguration(scope, establishmentId, product.id)
    return details
  }

  private async validateList(
    scope: MrpDatabaseRepositories,
    product: Product,
    brandId: string | undefined,
  ): Promise<void> {
    if (product.stockControl !== ProductStockControl.ByBrand) {
      if (brandId !== undefined) {
        throw new BadRequestError('O produto de estoque único não possui marcas.')
      }
      return
    }
    if (brandId === undefined) {
      throw new BadRequestError('Informe a marca da embalagem de venda.')
    }

    const brand = await scope.brandsRepository.findById(product.id, brandId)
    if (!brand || brand.productId !== product.id) {
      throw new NotFoundError('Marca não encontrada.')
    }
  }

  private async validateName(
    scope: MrpDatabaseRepositories,
    request: Request,
    name: string,
  ): Promise<void> {
    const salePackagings = await scope.salePackagingsRepository.findManyByProductAndBrand(
      request.actor.establishmentId,
      request.productId,
      request.brandId,
    )
    const normalizedName = name.toLocaleLowerCase()
    if (
      salePackagings.some(
        (salePackaging) =>
          salePackaging.name.trim().toLocaleLowerCase() === normalizedName,
      )
    ) {
      throw new ConflictError('Já existe uma embalagem com este nome neste produto.')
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
      throw new AuthorizationError(
        'Somente gestores podem adicionar embalagens de venda.',
      )
    }
  }

  private validateInput(input: SalePackagingInput): void {
    const result = this.salePackagingValidation.execute(input)
    if (result !== 'valid') {
      throw new BadRequestError(SALE_PACKAGING_VALIDATION_MESSAGES[result])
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
}
