import { useState } from 'react'

import type { Brand, SalePackaging } from '@balcato/core/mrp/domain/entities'
import type { ProductPricingDetails } from '@balcato/core/mrp/domain/structures'

import { useUpdateSalePackagingAction } from '@/ui/mrp/hooks/use-update-sale-packaging-action'
import { useToast } from '@/ui/shared/hooks/use-toast'

import { isSinglePriceList } from './is-single-price-list'

const STATUS_ERROR_MESSAGE =
  'Não foi possível alterar o status da embalagem. Tente novamente.'

export type UseProductSalePackagingsCardProps = {
  canManage: boolean
  details: ProductPricingDetails
  onAdd: (brand: Brand | undefined, target: HTMLElement) => void
  onEdit: (
    salePackaging: SalePackaging,
    brand: Brand | undefined,
    target: HTMLElement,
  ) => void
  productId: string
}

export function useProductSalePackagingsCard({
  canManage,
  details,
  onAdd,
  onEdit,
  productId,
}: UseProductSalePackagingsCardProps) {
  const { updateSalePackaging } = useUpdateSalePackagingAction(productId)
  const { showErrorToast } = useToast()
  // The status requested for each packaging whose change is still being saved.
  const [pendingStatuses, setPendingStatuses] = useState<Record<string, boolean>>({})

  function clearPendingStatus(salePackagingId: string) {
    setPendingStatuses(({ [salePackagingId]: _settled, ...others }) => others)
  }

  async function handleStatusChange(salePackagingId: string, isActive: boolean) {
    if (salePackagingId in pendingStatuses) return

    setPendingStatuses((current) => ({ ...current, [salePackagingId]: isActive }))
    try {
      await updateSalePackaging({ salePackagingId, input: { isActive } })
    } catch (error) {
      showErrorToast(
        error instanceof Error && error.message ? error.message : STATUS_ERROR_MESSAGE,
      )
    } finally {
      clearPendingStatus(salePackagingId)
    }
  }

  const isByBrand = details.mode === 'resale-by-brand'
  const lists = details.salePackagingLists
  const singleList = isByBrand ? [] : (lists[0]?.salePackagings ?? [])
  // Operators only read, so they always see the packaging tables.
  const isSinglePrice =
    canManage &&
    lists.length > 0 &&
    lists.every((list) => isSinglePriceList(list.salePackagings))

  function handleAddSingle(target: HTMLElement) {
    onAdd(undefined, target)
  }

  return {
    isByBrand,
    isSinglePrice,
    lists,
    singleList,
    pendingStatuses,
    handleAddSingle: canManage ? handleAddSingle : undefined,
    handleAddPackaging: handleAddSingle,
    // The header offers to add only beside a table that already has rows.
    handleHeaderAdd:
      canManage && singleList.length > 0 && !isSinglePrice ? handleAddSingle : undefined,
    handleEditSingle: (salePackaging: SalePackaging, target: HTMLElement) =>
      onEdit(salePackaging, undefined, target),
    handleStatusChange,
  }
}
