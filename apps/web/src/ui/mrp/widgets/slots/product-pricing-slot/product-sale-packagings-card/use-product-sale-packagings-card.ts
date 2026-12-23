import { useState } from 'react'

import { useUpdateSalePackagingAction } from '@/ui/mrp/hooks/use-update-sale-packaging-action'
import { useToast } from '@/ui/shared/hooks/use-toast'

const STATUS_ERROR_MESSAGE =
  'Não foi possível alterar o status da embalagem. Tente novamente.'

export function useProductSalePackagingsCard(productId: string) {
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

  return { pendingStatuses, handleStatusChange }
}
