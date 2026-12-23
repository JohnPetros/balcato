import type { PdvDatabaseRepositories } from '#pdv/interfaces/pdv-database.ts'
import { DiscountStatus } from '#pdv/domain/structures/discount-status.ts'
import { ProductCategory } from '#mrp/domain/structures/product-category.ts'
import type { DiscountComponent } from '#pdv/domain/structures/discount-component.ts'
import type { ResaleDiscountComponent } from '#pdv/domain/structures/resale-discount-component.ts'
import type { ProductSalesConfiguration } from '#mrp/domain/structures/product-sales-configuration.ts'
import type { PdvDatabase } from '#pdv/interfaces/pdv-database.ts'
import type { UseCase } from '#shared/interfaces/use-case.ts'
import { ListCombosUseCase } from '#pdv/use-cases/list-combos-use-case.ts'
type Request = {
  readonly establishmentId: string
  readonly productId: string
  readonly configuration: ProductSalesConfiguration | null
  readonly state: 'available' | 'deleted'
}
export class RevalidateCombosForProductUseCase
  implements UseCase<Request, readonly string[]>
{
  constructor(private readonly database: PdvDatabase) {}
  async execute(request: Request): Promise<readonly string[]> {
    return this.database.run(async ({ discountsRepository }: PdvDatabaseRepositories) => {
      const combos = await discountsRepository.findManyByProductId(
        request.establishmentId,
        request.productId,
      )
      const changed: string[] = []
      for (const combo of combos) {
        if (
          combo.establishmentId !== request.establishmentId ||
          combo.status !== DiscountStatus.Active
        )
          continue
        if (
          !combo.components.some((component) => component.productId === request.productId)
        )
          continue
        if (
          combo.components.some(
            (component) =>
              component.productId === request.productId &&
              !this.valid(component, request.configuration),
          )
        ) {
          await discountsRepository.setStatus(
            request.establishmentId,
            combo.id,
            DiscountStatus.Inactive,
            combo.updatedAt,
          )
          changed.push(combo.id)
        }
      }
      return changed
    })
  }
  private valid(
    component: DiscountComponent,
    configuration: ProductSalesConfiguration | null,
  ): boolean {
    if (configuration?.status !== 'active') return false
    if (component.kind === 'resale')
      return this.validSalePackaging(component, configuration.salePackagings)
    return ListCombosUseCase.evaluate(component, {
      productId: configuration.productId,
      name: configuration.name,
      kind: configuration.categories.includes(ProductCategory.Portion)
        ? 'portion'
        : 'resale',
      stockControl: configuration.stockControl,
      isActive: configuration.status === 'active',
      isAvailable: true,
      sizes: configuration.sizes.map((size) => ({
        sizeId: size.sizeId,
        name: size.name,
        quantity: 1,
        basePrice: size.price,
        isActive: size.isActive,
        isAvailable: true,
        accompaniments: size.accompaniments.map((item) => ({
          accompanimentId: item.accompanimentId,
          name: item.name,
          type: item.type,
          quantityPerPortion: 1,
          basePrice: item.basePrice,
          isActive: item.isActive,
          isAvailable: true,
        })),
      })),
      salePackagings: [],
      resaleBrands: [],
    }).valid
  }
  /**
   * A payload without `salePackagings` predates sale packagings, and a component
   * without a packaging was already reconciled by the migration: both are kept.
   */
  private validSalePackaging(
    component: ResaleDiscountComponent,
    salePackagings: ProductSalesConfiguration['salePackagings'],
  ): boolean {
    if (!component.salePackagingId || !salePackagings) return true
    return salePackagings.some(
      (salePackaging) =>
        salePackaging.salePackagingId === component.salePackagingId &&
        salePackaging.brandId === component.brandId &&
        salePackaging.isActive,
    )
  }
}
