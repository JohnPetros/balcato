import { useEffect } from 'react'

import { productStockRoute } from '@/constants/routes'
import { useProductPricingQuery } from '@/ui/mrp/hooks/use-product-pricing-query'
import { useNavigation } from '@/ui/shared/hooks/use-navigation'
import { useProductPricingActions } from './use-product-pricing-actions'

export type { ProductPricingAction } from './use-product-pricing-actions'

export function useProductPricingSlot(productId: string) {
  const { pricing, pricingError, isLoadingPricing, isRefreshingPricing, retryPricing } =
    useProductPricingQuery(productId)
  const { navigateTo, navigateToPath } = useNavigation()
  const { closeAction, ...actions } = useProductPricingActions()
  const isUnsupported = Boolean(
    pricing &&
      !pricing.product.categories.includes('portion') &&
      !pricing.product.categories.includes('resale'),
  )

  useEffect(() => {
    if (isUnsupported) void navigateToPath(productStockRoute(productId))
  }, [isUnsupported, navigateToPath, productId])

  function handleBack() {
    void navigateTo('products')
  }

  function handleRetry() {
    void retryPricing()
  }

  async function handleActionSuccess() {
    closeAction()
    await retryPricing()
  }

  return {
    ...actions,
    pricingError,
    isLoadingPricing,
    isRefreshingPricing,
    pricing,
    handleActionSuccess,
    handleBack,
    handleRetry,
  }
}
