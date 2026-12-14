import type { ProductBrandStock, ProductUnit } from '@balcato/core/mrp/domain/structures'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { useFormatQuantity } from '@/ui/shared/hooks/use-format-quantity'

export type ProductBrandRow = ProductBrandStock & {
  formattedPackagePrice: string
  formattedPackageQuantity: string
  formattedStockQuantity: string
  formattedUnitPrice: string
}

export function useProductBrandsCard(
  brands: readonly ProductBrandStock[],
  unit: ProductUnit,
) {
  const formatCurrency = useFormatCurrency()
  const formatQuantity = useFormatQuantity()
  const rows: ProductBrandRow[] = brands.map((brandStock) => ({
    ...brandStock,
    formattedPackagePrice: formatCurrency(brandStock.brand.packagePrice),
    formattedPackageQuantity: formatQuantity(
      brandStock.brand.packageQuantity,
      brandStock.brand.unit ?? unit,
    ),
    formattedStockQuantity: formatQuantity(brandStock.stockQuantity, unit),
    formattedUnitPrice: `${formatCurrency(brandStock.unitPrice)} / ${brandStock.brand.unit ?? unit}`,
  }))

  return { rows }
}
