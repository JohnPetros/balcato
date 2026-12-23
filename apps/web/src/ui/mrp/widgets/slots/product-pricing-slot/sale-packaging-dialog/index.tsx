import type { Brand, SalePackaging } from '@balcato/core/mrp/domain/entities'

import { Dialog, DialogContent } from '@/ui/shadcn/dialog'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { SalePackagingDialogFooter } from './sale-packaging-dialog-footer'
import { SalePackagingDialogHeader } from './sale-packaging-dialog-header'
import { SalePackagingFields } from './sale-packaging-fields'
import { SalePackagingStatusField } from './sale-packaging-status-field'
import { useSalePackagingDialog } from './use-sale-packaging-dialog'

export type SalePackagingDialogProps = {
  brand?: Brand
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  productId: string
  productName: string
  salePackaging?: SalePackaging
  unit: string
}

export const SalePackagingDialog = (props: SalePackagingDialogProps) => {
  const { brand, isOpen, onOpenChange, productName, salePackaging, unit } = props
  const {
    errors,
    formError,
    handleActiveChange,
    handleSubmit,
    isActive,
    isEdit,
    isPending,
    register,
    stockPreview,
  } = useSalePackagingDialog(props)

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      {/* The pricing slot returns the focus; the empty-state opener goes after an add. */}
      <DialogContent
        className='max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-[520px]'
        finalFocus={false}
      >
        <SalePackagingDialogHeader
          brandName={brand?.name}
          productName={productName}
          salePackagingName={salePackaging?.name}
        />

        <form className='grid gap-4 p-5 sm:p-6' noValidate onSubmit={handleSubmit}>
          <SalePackagingFields errors={errors} register={register} unit={unit} />

          {salePackaging ? (
            <SalePackagingStatusField
              isActive={isActive}
              onActiveChange={handleActiveChange}
              salePackagingName={salePackaging.name}
            />
          ) : null}

          {stockPreview ? (
            <p className='flex items-start gap-3 rounded-xl bg-muted/70 p-4 text-sm text-muted-foreground'>
              <Icon className='mt-0.5 size-4 shrink-0' name='info' />
              <span>
                {stockPreview}
                {isEdit ? ' As vendas já registradas não mudam.' : ''}
              </span>
            </p>
          ) : null}

          {formError ? (
            <p
              className='rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm font-semibold text-destructive'
              role='alert'
            >
              {formError}
            </p>
          ) : null}

          <SalePackagingDialogFooter
            isEdit={isEdit}
            isPending={isPending}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
