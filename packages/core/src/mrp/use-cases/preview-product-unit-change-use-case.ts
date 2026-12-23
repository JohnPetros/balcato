import type { MrpDatabaseRepositories } from '#mrp/interfaces/mrp-database.ts'
import { UserProfile } from '#identity/domain/structures/user-profile.ts'
import type { Brand } from '#mrp/domain/entities/brand.ts'
import type { Product } from '#mrp/domain/entities/product.ts'
import type { SalePackagingsRepository } from '#mrp/interfaces/sale-packagings-repository.ts'
import { ProductUnit } from '#mrp/domain/structures/product-unit.ts'
import type { ProductActor } from '#mrp/domain/structures/product-actor.ts'
import type { PreviewProductUnitChangeInput } from '#mrp/domain/structures/preview-product-unit-change-input.ts'
import type { ProductUnitChangePreview } from '#mrp/domain/structures/product-unit-change-preview.ts'
import type { MrpDatabase } from '#mrp/interfaces/mrp-database.ts'
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from '#shared/domain/errors/index.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'

type Request = {
  readonly actor: ProductActor
  readonly productId: string
  readonly input: PreviewProductUnitChangeInput
}

export class PreviewProductUnitChangeUseCase
  implements UseCase<Request, ProductUnitChangePreview>
{
  constructor(private readonly database: MrpDatabase) {}

  async execute(request: Request): Promise<ProductUnitChangePreview> {
    this.validateActor(request.actor)
    this.validateUnit(request.input.targetUnit)

    return this.database.run(
      async ({
        productsRepository,
        brandsRepository,
        recipesRepository,
        recipeIngredientsRepository,
        stockBalancesRepository,
        productSizesRepository,
        productAccompanimentsRepository,
        salePackagingsRepository,
      }: MrpDatabaseRepositories) => {
        const product = await productsRepository.findById(
          request.actor.establishmentId,
          request.productId,
        )
        if (!product || product.establishmentId !== request.actor.establishmentId) {
          throw new NotFoundError('Produto não encontrado.')
        }
        if (product.unit === request.input.targetUnit) {
          throw new BadRequestError('A unidade de destino deve ser diferente da atual.')
        }

        const brands = await brandsRepository.findManyByProductId(
          request.actor.establishmentId,
          product.id,
        )
        const [balances, recipeYields, recipeIngredients, sizes, accompanimentLinks] =
          await Promise.all([
            stockBalancesRepository.countByProductId(
              request.actor.establishmentId,
              product.id,
            ),
            recipesRepository.countByProductId(request.actor.establishmentId, product.id),
            recipeIngredientsRepository.countByIngredientProductId(
              request.actor.establishmentId,
              product.id,
            ),
            productSizesRepository.countByProductId(
              request.actor.establishmentId,
              product.id,
            ),
            productAccompanimentsRepository.countByAccompanimentProductId(
              request.actor.establishmentId,
              product.id,
            ),
          ])

        const affectedBrands = this.listAffectedBrands(brands, product.id)
        const salePackagings = await this.listSalePackagings(
          salePackagingsRepository,
          product,
          affectedBrands,
        )

        return {
          currentUnit: product.unit,
          targetUnit: request.input.targetUnit,
          affected: {
            balances,
            brands: affectedBrands,
            recipeYields,
            recipeIngredients,
            sizes,
            salePackagings,
            accompanimentLinks,
            hasIdealStock: product.idealStock !== undefined,
            hasCurrentUnitCost: product.currentUnitCost !== undefined,
          },
        }
      },
    )
  }

  private listAffectedBrands(
    brands: readonly Brand[],
    productId: string,
  ): ProductUnitChangePreview['affected']['brands'] {
    return brands
      .filter((brand) => brand.productId === productId)
      .map(({ id, name }) => ({ brandId: id, brandName: name }))
      .sort(
        (left, right) =>
          left.brandName
            .trim()
            .toLocaleLowerCase()
            .localeCompare(right.brandName.trim().toLocaleLowerCase()) ||
          left.brandId.localeCompare(right.brandId),
      )
  }

  private async listSalePackagings(
    salePackagingsRepository: SalePackagingsRepository,
    product: Product,
    brands: ProductUnitChangePreview['affected']['brands'],
  ): Promise<ProductUnitChangePreview['affected']['salePackagings']> {
    const found = await salePackagingsRepository.findManyByProductId(
      product.establishmentId,
      product.id,
    )
    const owned = found.filter(
      (salePackaging) =>
        salePackaging.establishmentId === product.establishmentId &&
        salePackaging.productId === product.id,
    )
    const unbranded = owned
      .filter((salePackaging) => salePackaging.brandId === undefined)
      .map(({ id, name, quantity }) => ({ salePackagingId: id, name, quantity }))
    const branded = brands.flatMap(({ brandId, brandName }) =>
      owned
        .filter((salePackaging) => salePackaging.brandId === brandId)
        .map(({ id, name, quantity }) => ({
          salePackagingId: id,
          name,
          brandName,
          quantity,
        })),
    )
    return [...unbranded, ...branded]
  }

  private validateActor(actor: ProductActor): void {
    if (actor.profile !== UserProfile.Manager) {
      throw new AuthorizationError('Somente gestores podem alterar a unidade.')
    }
  }

  private validateUnit(unit: ProductUnit): void {
    if (!Object.values(ProductUnit).includes(unit)) {
      throw new BadRequestError('A unidade do produto é inválida.')
    }
  }
}
