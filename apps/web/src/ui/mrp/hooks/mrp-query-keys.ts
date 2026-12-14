import type {
  AccompanimentPortionListParams,
  AccompanimentTypeListParams,
  StockTransactionListParams,
} from '@balcato/core/mrp/domain/structures'

export const mrpQueryKeys = {
  all: ['mrp'] as const,
  products: () => [...mrpQueryKeys.all, 'products'] as const,
  productStock: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'stock'] as const,
  productRecipe: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'recipe'] as const,
  productPricing: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'pricing'] as const,
  productAccompaniments: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'accompaniments'] as const,
  accompanimentPortions: (
    productId: string,
    input: Omit<
      AccompanimentPortionListParams,
      'establishmentId' | 'accompanimentProductId'
    >,
  ) => [...mrpQueryKeys.products(), productId, 'accompaniment-portions', input] as const,
  accompanimentPortionCandidates: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'accompaniment-portion-candidates'] as const,
  globalAccompaniment: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'global-accompaniment'] as const,
  productSettings: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'settings'] as const,
  productUnitChangePreviews: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'unit-change-preview'] as const,
  productUnitChangePreview: (productId: string, targetUnit: string) =>
    [...mrpQueryKeys.productUnitChangePreviews(productId), targetUnit] as const,
  accompanimentCandidates: (productId: string) =>
    [...mrpQueryKeys.products(), productId, 'accompaniment-candidates'] as const,
  accompanimentTypes: (input: Omit<AccompanimentTypeListParams, 'establishmentId'>) =>
    [...mrpQueryKeys.all, 'accompaniment-types', input] as const,
  productionPreview: (productId: string, quantity: number) =>
    [...mrpQueryKeys.productRecipe(productId), 'preview', quantity] as const,
  stockTransactions: (productId: string, input: StockTransactionListParams) =>
    [...mrpQueryKeys.productStock(productId), 'transactions', input] as const,
}
