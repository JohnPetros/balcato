import { useState } from 'react'

import { useRemoveSalePackagingAction } from '@/ui/mrp/hooks/use-remove-sale-packaging-action'
import { useSalePackagingRemovalImpactQuery } from '@/ui/mrp/hooks/use-sale-packaging-removal-impact-query'

const REMOVE_ERROR_MESSAGE = 'Não foi possível remover a embalagem. Tente novamente.'

export type UseRemoveSalePackagingDialogProps = {
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  productId: string
  salePackagingId: string
}

export function useRemoveSalePackagingDialog({
  onOpenChange,
  onSuccess,
  productId,
  salePackagingId,
}: UseRemoveSalePackagingDialogProps) {
  const {
    removalImpact,
    removalImpactError,
    isLoadingRemovalImpact,
    retryRemovalImpact,
  } = useSalePackagingRemovalImpactQuery(productId, salePackagingId)
  const { isPending, removeSalePackaging } = useRemoveSalePackagingAction(productId)
  const [formError, setFormError] = useState<string | null>(null)

  async function handleConfirm() {
    setFormError(null)
    try {
      await removeSalePackaging(salePackagingId)
    } catch (error) {
      setFormError(
        error instanceof Error && error.message ? error.message : REMOVE_ERROR_MESSAGE,
      )
      return
    }
    onOpenChange(false)
    onSuccess()
  }

  function handleRetry() {
    void retryRemovalImpact()
  }

  // The confirmation never states or allows a removal from a stale or failed impact.
  const isImpactReady = Boolean(removalImpact) && !isLoadingRemovalImpact

  return {
    combos: isImpactReady ? removalImpact?.combos : undefined,
    formError,
    handleConfirm,
    handleRetry,
    hasImpactError: Boolean(removalImpactError) && !isLoadingRemovalImpact,
    isLoadingImpact: isLoadingRemovalImpact,
    isPending,
  }
}
