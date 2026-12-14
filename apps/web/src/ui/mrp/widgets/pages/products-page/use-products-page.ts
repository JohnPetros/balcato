import { useState } from 'react'
import { UserProfile } from '@balcato/core/identity/domain/structures'

import { type ProductsSearch, useProductsQuery } from '@/ui/mrp/hooks/use-products-query'
import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'

export type ProductsPageHookProps = {
  search: ProductsSearch
  onSearchChange: (search: ProductsSearch) => void
}

export function useProductsPage({ search, onSearchChange }: ProductsPageHookProps) {
  const { account } = useAuthContext()
  const {
    data: productsPage,
    isError: hasProductsError,
    isLoading: isLoadingProducts,
    isPending: isPendingProducts,
    isFetching: isFetchingProducts,
    isPlaceholderData: isPlaceholderProducts,
    refetch: refetchProducts,
  } = useProductsQuery(search)
  const [isFilterOpen, setFilterOpen] = useState(false)
  const hasFilters = Boolean(
    search.search ||
      search.categories.length ||
      search.usedAsAccompanimentId ||
      search.status ||
      search.stockSituation,
  )

  function handleEmptyStateClear() {
    onSearchChange({
      ...search,
      search: '',
      categories: [],
      usedAsAccompanimentId: undefined,
      status: undefined,
      stockSituation: undefined,
      page: 1,
    })
  }

  function handleOpenFilter() {
    setFilterOpen(true)
  }

  function handleFilterOpenChange(open: boolean) {
    setFilterOpen(open)
  }

  return {
    canManageProducts: account?.profile === UserProfile.Manager,
    canManageTypes: account?.profile === UserProfile.Manager,
    hasProductsError,
    hasFilters,
    isFilterOpen,
    isLoadingProducts,
    isPendingProducts,
    isPageLoadingProducts: isFetchingProducts && isPlaceholderProducts,
    isRefreshingProducts:
      isFetchingProducts && Boolean(productsPage) && !isPlaceholderProducts,
    productsPage,
    handleEmptyStateClear,
    handleFilterOpenChange,
    handleOpenFilter,
    refetchProducts,
  }
}

export type { ProductsSearch }
