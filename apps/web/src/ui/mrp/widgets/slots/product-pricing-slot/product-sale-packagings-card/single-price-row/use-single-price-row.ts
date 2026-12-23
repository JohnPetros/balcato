import { useState, type KeyboardEvent } from 'react'

import type { SalePackaging } from '@balcato/core/mrp/domain/entities'
import { salePackagingFormSchema } from '@balcato/validation'

import { useRegisterSalePackagingAction } from '@/ui/mrp/hooks/use-register-sale-packaging-action'
import { useUpdateSalePackagingAction } from '@/ui/mrp/hooks/use-update-sale-packaging-action'
import { SINGLE_UNIT_PACKAGING_NAME } from '@/ui/mrp/utils/is-single-unit-packaging'
import { formatDecimal } from '@/ui/shared/hooks/use-format-decimal'
import { useToast } from '@/ui/shared/hooks/use-toast'

const SAVE_ERROR_MESSAGE = 'Não foi possível salvar o preço. Tente novamente.'

export type UseSinglePriceRowProps = {
  brandId?: string
  productId: string
  salePackaging?: SalePackaging
}

export function useSinglePriceRow({
  brandId,
  productId,
  salePackaging,
}: UseSinglePriceRowProps) {
  const savedValue = salePackaging ? formatDecimal(salePackaging.price) : ''
  const { registerSalePackaging } = useRegisterSalePackagingAction(productId)
  const { updateSalePackaging } = useUpdateSalePackagingAction(productId)
  const { showErrorToast } = useToast()
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)

  function discardDraft() {
    setDraft(null)
    setError(undefined)
  }

  async function handleBlur() {
    if (draft === null || isSaving) return
    const value = draft.trim()
    // A price is removed with its packaging, never by leaving the field empty.
    if (!value || value === savedValue) return discardDraft()

    const parsed = salePackagingFormSchema.shape.price.safeParse(value)
    if (!parsed.success) return setError(parsed.error.issues[0]?.message)

    const price = Number(value.replace(',', '.'))
    setError(undefined)
    setIsSaving(true)
    try {
      if (salePackaging) {
        await updateSalePackaging({
          salePackagingId: salePackaging.id,
          input: { price },
        })
      } else {
        await registerSalePackaging({
          brandId,
          input: { name: SINGLE_UNIT_PACKAGING_NAME, quantity: 1, price },
        })
      }
      setDraft(null)
    } catch (cause) {
      showErrorToast(
        cause instanceof Error && cause.message ? cause.message : SAVE_ERROR_MESSAGE,
      )
    } finally {
      setIsSaving(false)
    }
  }

  return {
    error,
    isSaving,
    value: draft ?? savedValue,
    handleBlur,
    handleChange: setDraft,
    handleKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') event.currentTarget.blur()
      if (event.key === 'Escape') discardDraft()
    },
  }
}
