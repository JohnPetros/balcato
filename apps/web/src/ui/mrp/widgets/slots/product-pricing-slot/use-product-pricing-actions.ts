import { useEffect, useRef, useState } from 'react'

import type { Brand, SalePackaging } from '@balcato/core/mrp/domain/entities'
import type { ProductSizePricing } from '@balcato/core/mrp/domain/structures'

export type ProductPricingAction =
  | { kind: 'add' }
  | { kind: 'edit'; size: ProductSizePricing }
  | { kind: 'remove'; size: ProductSizePricing }
  | { kind: 'add-sale-packaging'; brand?: Brand }
  | { kind: 'edit-sale-packaging'; salePackaging: SalePackaging; brand?: Brand }
  | { kind: 'remove-sale-packaging'; salePackaging: SalePackaging }

// The dialog a pricing card has open, and the focus that goes back once it closes.
export function useProductPricingActions() {
  const [selectedAction, setSelectedAction] = useState<ProductPricingAction>()
  const lastFocusTarget = useRef<HTMLElement | null>(null)
  const hadAction = useRef(false)

  useEffect(() => {
    if (!selectedAction && hadAction.current) {
      restoreFocus(lastFocusTarget.current)
      lastFocusTarget.current = null
    }
    hadAction.current = Boolean(selectedAction)
  }, [selectedAction])

  function openAction(action: ProductPricingAction, target: HTMLElement) {
    lastFocusTarget.current = target
    setSelectedAction(action)
  }

  function handleAdd(target: HTMLElement) {
    openAction({ kind: 'add' }, target)
  }

  function handleEdit(size: ProductSizePricing, target: HTMLElement) {
    openAction({ kind: 'edit', size }, target)
  }

  function handleRemove(size: ProductSizePricing, target: HTMLElement) {
    openAction({ kind: 'remove', size }, target)
  }

  function handleAddSalePackaging(brand: Brand | undefined, target: HTMLElement) {
    openAction({ kind: 'add-sale-packaging', brand }, target)
  }

  function handleEditSalePackaging(
    salePackaging: SalePackaging,
    brand: Brand | undefined,
    target: HTMLElement,
  ) {
    openAction({ kind: 'edit-sale-packaging', salePackaging, brand }, target)
  }

  function handleRemoveSalePackaging(salePackaging: SalePackaging, target: HTMLElement) {
    openAction({ kind: 'remove-sale-packaging', salePackaging }, target)
  }

  function closeAction() {
    setSelectedAction(undefined)
  }

  function handleActionOpenChange(isOpen: boolean) {
    if (!isOpen) closeAction()
  }

  return {
    selectedAction,
    closeAction,
    handleActionOpenChange,
    handleAdd,
    handleAddSalePackaging,
    handleEdit,
    handleEditSalePackaging,
    handleRemove,
    handleRemoveSalePackaging,
  }
}

// The control that opened a dialog can be gone after it succeeds, such as the button of a
// removed packaging or of an empty state; the sale packagings card then takes the focus.
function restoreFocus(target: HTMLElement | null) {
  if (!target) return
  if (target.isConnected) target.focus()
  else document.getElementById('sale-packagings')?.focus()
}
