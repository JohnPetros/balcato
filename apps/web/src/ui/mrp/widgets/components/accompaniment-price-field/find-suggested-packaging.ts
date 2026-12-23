import type {
  ProductPricingDetails,
  ProductUnit,
} from '@balcato/core/mrp/domain/structures'

export type SuggestedPackaging = {
  name: string
  quantity: number
  unit: ProductUnit
}

// The API returns only the proposed price. The packaging behind it is the first active one
// with quantity 1: the product's own or, by brand, the main brand's.
export function findSuggestedPackaging(
  pricing: ProductPricingDetails | undefined,
): SuggestedPackaging | null {
  if (!pricing || pricing.suggestedAccompanimentPrice === null) return null

  const list =
    pricing.mode === 'resale-by-brand'
      ? pricing.salePackagingLists.find(({ isPrimaryBrand }) => isPrimaryBrand)
      : pricing.salePackagingLists[0]
  const packaging = list?.salePackagings.find(
    ({ isActive, quantity }) => isActive && quantity === 1,
  )
  if (!packaging) return null

  const { name, quantity } = packaging
  return { name, quantity, unit: pricing.product.unit }
}
