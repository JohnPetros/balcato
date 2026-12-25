import { ProductStockControl } from '#mrp/domain/structures/product-stock-control.ts'
import { SaleItemKind } from '#pdv/domain/structures/sale-item-kind.ts'
import { SalesCatalogAvailability } from '#pdv/domain/structures/sales-catalog-availability.ts'
import type { SalesCatalogProduct } from '#pdv/domain/structures/sales-catalog-product.ts'
import type { SalesCatalogSalePackaging } from '#pdv/domain/structures/sales-catalog-sale-packaging.ts'
import type { BusinessRuleStrategy } from '#shared/domain/strategies/business-rule-strategy.ts'

/** Classifies a catalog product as sellable, out of stock or without a valid price. */
export class SalesCatalogAvailabilityStrategy
  implements BusinessRuleStrategy<SalesCatalogProduct, SalesCatalogAvailability>
{
  execute(product: SalesCatalogProduct): SalesCatalogAvailability {
    if (!this.hasValidPrice(product)) return SalesCatalogAvailability.MissingPrice
    if (!this.hasStock(product)) return SalesCatalogAvailability.OutOfStock

    return SalesCatalogAvailability.Available
  }

  private hasValidPrice(product: SalesCatalogProduct): boolean {
    if (product.kind === SaleItemKind.Portion) return this.hasPricedSize(product)

    return this.findSellablePackagings(product).length > 0
  }

  private hasStock(product: SalesCatalogProduct): boolean {
    if (!product.isAvailable) return false
    if (product.kind === SaleItemKind.Portion) return true

    return this.findSellablePackagings(product).some(
      (salePackaging) => salePackaging.isAvailable,
    )
  }

  private hasPricedSize(product: SalesCatalogProduct): boolean {
    return product.sizes.some(
      (size) => size.isActive && this.isValidPrice(size.basePrice),
    )
  }

  /** Active, priced packagings of the product or of its active brands. */
  private findSellablePackagings(
    product: SalesCatalogProduct,
  ): readonly SalesCatalogSalePackaging[] {
    const salePackagings =
      product.stockControl === ProductStockControl.Single
        ? product.salePackagings
        : product.resaleBrands
            .filter((brand) => brand.isActive)
            .flatMap((brand) => brand.salePackagings)

    return salePackagings.filter(
      (salePackaging) =>
        salePackaging.isActive && this.isValidPrice(salePackaging.basePrice),
    )
  }

  private isValidPrice(price: number | undefined): boolean {
    return price !== undefined && Number.isFinite(price) && price >= 0
  }
}
