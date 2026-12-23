import type { SalePackagingRemovalImpact } from '#mrp/domain/structures/sale-packaging-removal-impact.ts'

export interface SalePackagingCombosProvider {
  findCombosRequiring(input: {
    establishmentId: string
    productId: string
    salePackagingId: string
  }): Promise<SalePackagingRemovalImpact['combos']>
}
