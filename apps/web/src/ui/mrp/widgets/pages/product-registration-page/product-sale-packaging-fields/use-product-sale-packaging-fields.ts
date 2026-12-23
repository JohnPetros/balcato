import { useState } from 'react'

import { isSinglePriceDraftList } from '@/ui/mrp/utils/is-single-unit-packaging'

import type { SalePackagingDraft } from '../use-product-registration-page'

// The view follows added and removed rows, so it never swaps while the user is typing.
export function useProductSalePackagingFields(
  salePackagings: readonly SalePackagingDraft[],
) {
  const rowIds = salePackagings.map((row) => row.id).join()
  const isSingleList = isSinglePriceDraftList(salePackagings)
  const [view, setView] = useState({ rowIds, isSingle: isSingleList })
  if (view.rowIds !== rowIds) setView({ rowIds, isSingle: isSingleList })

  return { isSinglePrice: view.isSingle && isSingleList }
}
