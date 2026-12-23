import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'
import type { ProductActor } from '#mrp/domain/structures/product-actor.ts'
import type { SalePackagingRemovalImpact } from '#mrp/domain/structures/sale-packaging-removal-impact.ts'
import type {
  MrpDatabase,
  MrpDatabaseRepositories,
} from '#mrp/interfaces/mrp-database.ts'
import type { SalePackagingCombosProvider } from '#mrp/interfaces/sale-packaging-combos-provider.ts'
import { AuthorizationError, NotFoundError } from '#shared/domain/errors/index.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'

type Request = {
  readonly actor: ProductActor
  readonly productId: string
  readonly salePackagingId: string
}

export class GetSalePackagingRemovalImpactUseCase
  implements UseCase<Request, SalePackagingRemovalImpact>
{
  constructor(
    private readonly database: MrpDatabase,
    private readonly combosProvider: SalePackagingCombosProvider,
  ) {}

  async execute(request: Request): Promise<SalePackagingRemovalImpact> {
    this.validateActor(request.actor)

    const salePackaging = await this.database.run((scope) =>
      this.findSalePackaging(scope, request),
    )
    // The provider reads outside the MRP transaction, which owns no Combo data.
    const combos = await this.combosProvider.findCombosRequiring({
      establishmentId: request.actor.establishmentId,
      productId: request.productId,
      salePackagingId: salePackaging.id,
    })

    return { salePackagingName: salePackaging.name, combos }
  }

  private async findSalePackaging(
    scope: MrpDatabaseRepositories,
    request: Request,
  ): Promise<SalePackaging> {
    const { establishmentId } = request.actor
    const product = await scope.productsRepository.findById(
      establishmentId,
      request.productId,
    )
    if (!product || product.establishmentId !== establishmentId) {
      throw new NotFoundError('Produto não encontrado.')
    }
    const salePackaging = await scope.salePackagingsRepository.findById(
      establishmentId,
      product.id,
      request.salePackagingId,
    )
    if (
      !salePackaging ||
      salePackaging.establishmentId !== establishmentId ||
      salePackaging.productId !== product.id
    ) {
      throw new NotFoundError('Embalagem de venda não encontrada.')
    }
    return salePackaging
  }

  private validateActor(actor: ProductActor): void {
    if (actor.profile !== UserProfile.Manager) {
      throw new AuthorizationError(
        'Somente gestores podem consultar a remoção de embalagens de venda.',
      )
    }
  }
}
