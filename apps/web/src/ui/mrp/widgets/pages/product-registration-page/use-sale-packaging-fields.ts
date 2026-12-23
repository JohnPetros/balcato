import { useEffect, useRef } from 'react'

import { SINGLE_UNIT_PACKAGING_NAME } from '@/ui/mrp/utils/is-single-unit-packaging'

import { isSinglePriceDraftList } from './product-sale-packaging-fields/use-product-sale-packaging-fields'

import type {
  ProductSalePackagingFieldsModel,
  SalePackagingDraft,
} from './use-product-registration-page'

export const ADD_SALE_PACKAGING_BUTTON_ID = 'product-add-sale-packaging'

export function getRemoveSalePackagingButtonId(rowId: string) {
  return `product-${rowId}-remove`
}

type UseSalePackagingFieldsProps = Omit<
  ProductSalePackagingFieldsModel,
  'onAddSalePackaging' | 'onRemoveSalePackaging' | 'onSalePackagingChange'
> & {
  onDraftsChange: (salePackagings: SalePackagingDraft[]) => void
}

export function useSalePackagingFields({
  onDraftsChange,
  ...fields
}: UseSalePackagingFieldsProps): ProductSalePackagingFieldsModel {
  const { salePackagings } = fields
  // The suggested row is `sale-packaging-0`, so added rows count from one.
  const nextId = useRef(1)
  const focusTargetId = useRef<string | null>(null)

  // Removing a row removes its focused button, so a neighbouring control takes the focus.
  useEffect(() => {
    const targetId = focusTargetId.current
    if (!targetId) return
    focusTargetId.current = null
    document.getElementById(targetId)?.focus()
  })

  function onAddSalePackaging() {
    const id = `sale-packaging-${nextId.current++}`
    // The link that expands a single price disappears, so the new row takes the focus.
    if (salePackagings.length === 1) focusTargetId.current = `product-${id}-name`
    onDraftsChange([
      ...salePackagings,
      { id, name: '', quantity: '', price: '', isSuggested: false },
    ])
  }

  function onSalePackagingChange(rowId: string, changes: Partial<SalePackagingDraft>) {
    onDraftsChange(
      salePackagings.map((row) => (row.id === rowId ? { ...row, ...changes } : row)),
    )
  }

  function onRemoveSalePackaging(rowId: string) {
    const nextRow =
      salePackagings[salePackagings.findIndex((row) => row.id === rowId) + 1]
    const others = salePackagings.filter((row) => row.id !== rowId)
    // The single price has no remove button, so its link takes the focus.
    focusTargetId.current =
      nextRow && !isSinglePriceDraftList(others)
        ? getRemoveSalePackagingButtonId(nextRow.id)
        : ADD_SALE_PACKAGING_BUTTON_ID
    // With no row left, the empty single price comes back.
    onDraftsChange(
      others.length > 0
        ? others
        : [
            {
              id: `sale-packaging-${nextId.current++}`,
              name: SINGLE_UNIT_PACKAGING_NAME,
              quantity: '1',
              price: '',
              isSuggested: true,
            },
          ],
    )
  }

  return {
    ...fields,
    onAddSalePackaging,
    onRemoveSalePackaging,
    onSalePackagingChange,
  }
}
