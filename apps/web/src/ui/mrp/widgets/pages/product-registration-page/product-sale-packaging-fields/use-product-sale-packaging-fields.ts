import { useState } from 'react'

import { isSingleUnitPackaging } from '@/ui/mrp/utils/is-single-unit-packaging'

import type { SalePackagingDraft } from '../use-product-registration-page'

export function isSinglePriceDraftList(salePackagings: readonly SalePackagingDraft[]) {
  const [first, ...others] = salePackagings
  return (
    first !== undefined &&
    others.length === 0 &&
    isSingleUnitPackaging(first.name, first.quantity)
  )
}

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
