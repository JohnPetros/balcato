import type {
  ProductCategory,
  ProductCategoryDependency,
  ProductPricingDetails,
} from '@balcato/core/mrp/domain/structures'

import { useProductPricingQuery } from '@/ui/mrp/hooks/use-product-pricing-query'
import { useNavigation } from '@/ui/shared/hooks/use-navigation'

import { getDependencyPath } from './get-dependency-path'

export type CategoryDependencyDialogProps = {
  category: ProductCategory
  dependencies: readonly ProductCategoryDependency[]
  error?: string
  isPending: boolean
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
  open: boolean
  productId: string
  productName: string
  savedCategories: readonly ProductCategory[]
  canRemove: boolean
  isLoading: boolean
  isRefreshing?: boolean
  onRetry: () => void
}

export type BlockingSalePackaging = {
  brandName?: string
  id: string
  name: string
  price: number
}

export function useCategoryDependencyDialog(props: CategoryDependencyDialogProps) {
  // Sale packagings block the Resale removal with their own list. The impact only counts
  // them, so the list comes from the product pricing.
  const salePackagingDependency =
    props.isLoading || props.error
      ? undefined
      : props.dependencies.find(({ kind }) => kind === 'sale-packaging')
  const { pricing, pricingError, isLoadingPricing, isRefreshingPricing, retryPricing } =
    useProductPricingQuery(salePackagingDependency?.productId ?? '')
  const { navigateToPath } = useNavigation()
  const salePackagings = listSalePackagings(pricing)

  function handleOpenChange(open: boolean) {
    if (props.isPending) return
    props.onOpenChange(open)
  }

  function handleDependencyAction(dependency: ProductCategoryDependency) {
    void navigateToPath(getDependencyPath(dependency, props))
  }

  function handleViewPackagings() {
    if (salePackagingDependency) handleDependencyAction(salePackagingDependency)
  }

  function handleRetryPackagings() {
    void retryPricing()
  }

  return {
    hasPackagingsError: pricingError,
    isLoadingPackagings: isLoadingPricing,
    isRefreshingPackagings: isRefreshingPricing,
    salePackagingDependency,
    salePackagings,
    handleDependencyAction,
    handleOpenChange,
    handleRetryPackagings,
    handleViewPackagings,
  }
}

function listSalePackagings(
  pricing: ProductPricingDetails | undefined,
): readonly BlockingSalePackaging[] {
  return (pricing?.salePackagingLists ?? []).flatMap(({ brand, salePackagings }) =>
    salePackagings.map(({ id, name, price }) => ({
      brandName: brand?.name,
      id,
      name,
      price,
    })),
  )
}
