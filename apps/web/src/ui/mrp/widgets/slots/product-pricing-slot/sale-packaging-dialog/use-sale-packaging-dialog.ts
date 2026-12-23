import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'

import type { Brand, SalePackaging } from '@balcato/core/mrp/domain/entities'
import { ConflictError } from '@balcato/core/shared/domain/errors'
import { salePackagingFormSchema } from '@balcato/validation'

import { useRegisterSalePackagingAction } from '@/ui/mrp/hooks/use-register-sale-packaging-action'
import { useUpdateSalePackagingAction } from '@/ui/mrp/hooks/use-update-sale-packaging-action'
import { formatDecimal } from '@/ui/shared/hooks/use-format-decimal'
import { useFormatQuantity } from '@/ui/shared/hooks/use-format-quantity'

export type SalePackagingFormValues = z.infer<typeof salePackagingFormSchema>

type FormValues = SalePackagingFormValues

const SAVE_ERROR_MESSAGE = 'Não foi possível salvar a embalagem. Tente novamente.'

export type UseSalePackagingDialogProps = {
  brand?: Brand
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  productId: string
  salePackaging?: SalePackaging
  unit: string
}

export function useSalePackagingDialog({
  brand,
  onOpenChange,
  onSuccess,
  productId,
  salePackaging,
  unit,
}: UseSalePackagingDialogProps) {
  const isEdit = Boolean(salePackaging)
  const registerAction = useRegisterSalePackagingAction(productId)
  const updateAction = useUpdateSalePackagingAction(productId)
  const formatQuantity = useFormatQuantity()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<FormValues>({
    defaultValues: getDefaultValues(salePackaging),
    resolver: zodResolver(salePackagingFormSchema),
  })
  const { errors } = form.formState
  const isActive = form.watch('isActive')
  const name = form.watch('name').trim()
  const quantity = parseNumber(form.watch('quantity'))
  // What one sale writes off stock, shown once there is enough to say it.
  const stockPreview =
    Object.keys(errors).length === 0 && name && quantity > 0
      ? `Cada ${name} vendido baixa ${formatQuantity(quantity, unit)} do estoque.`
      : null

  async function save(values: FormValues) {
    const input = toSalePackagingInput(values)
    if (salePackaging) {
      await updateAction.updateSalePackaging({
        salePackagingId: salePackaging.id,
        input: { ...input, isActive: values.isActive },
      })
      return
    }
    await registerAction.registerSalePackaging({ brandId: brand?.id, input })
  }

  function showSaveError(error: unknown) {
    const message =
      error instanceof Error && error.message ? error.message : SAVE_ERROR_MESSAGE
    if (error instanceof ConflictError) {
      form.setError('name', { message }, { shouldFocus: true })
      return
    }
    setFormError(message)
  }

  async function handleValidSubmit(values: FormValues) {
    setFormError(null)
    try {
      await save(values)
    } catch (error) {
      showSaveError(error)
      return
    }
    onOpenChange(false)
    onSuccess()
  }

  return {
    errors,
    formError,
    handleActiveChange: (value: boolean) =>
      form.setValue('isActive', value, { shouldDirty: true }),
    handleSubmit: form.handleSubmit(handleValidSubmit),
    isActive,
    isEdit,
    isPending: registerAction.isPending || updateAction.isPending,
    register: form.register,
    stockPreview,
  }
}

function getDefaultValues(salePackaging?: SalePackaging): FormValues {
  if (!salePackaging) return { name: '', quantity: '', price: '', isActive: true }

  return {
    name: salePackaging.name,
    quantity: String(salePackaging.quantity).replace('.', ','),
    price: formatDecimal(salePackaging.price),
    isActive: salePackaging.isActive,
  }
}

function toSalePackagingInput({ name, quantity, price }: FormValues) {
  return { name: name.trim(), quantity: parseNumber(quantity), price: parseNumber(price) }
}

function parseNumber(value: string) {
  return Number(value.trim().replace(',', '.'))
}
