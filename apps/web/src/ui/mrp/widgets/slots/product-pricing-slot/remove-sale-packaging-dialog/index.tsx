import type { SalePackaging } from '@balcato/core/mrp/domain/entities'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/ui/shadcn/dialog'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { RemovalDialogFooter } from './removal-dialog-footer'
import { RemovalImpact } from './removal-impact'
import { useRemoveSalePackagingDialog } from './use-remove-sale-packaging-dialog'

export type RemoveSalePackagingDialogProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  productId: string
  productName: string
  salePackaging: SalePackaging
}

export const RemoveSalePackagingDialog = ({
  isOpen,
  onOpenChange,
  onSuccess,
  productId,
  productName,
  salePackaging,
}: RemoveSalePackagingDialogProps) => {
  const {
    combos,
    formError,
    handleConfirm,
    handleRetry,
    hasImpactError,
    isLoadingImpact,
    isPending,
  } = useRemoveSalePackagingDialog({
    onOpenChange,
    onSuccess,
    productId,
    salePackagingId: salePackaging.id,
  })

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      {/* The pricing slot returns the focus; the opener of a removal goes with its row. */}
      <DialogContent
        className='max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-[440px]'
        finalFocus={false}
      >
        <DialogHeader className='border-b border-border-soft p-5 pr-14 sm:p-6 sm:pr-14'>
          <span className='grid size-11 place-items-center rounded-xl bg-danger-soft text-danger'>
            <Icon name='trash-2' />
          </span>
          <DialogTitle className='mt-1'>Remover {salePackaging.name}?</DialogTitle>
          <DialogDescription>Esta ação não pode ser desfeita.</DialogDescription>
        </DialogHeader>

        <div className='grid gap-3 p-5 sm:p-6'>
          <p className='text-sm text-muted-foreground'>
            O {salePackaging.name} de{' '}
            <strong className='text-foreground'>{productName}</strong> deixa de ser
            vendido no PDV. As vendas já registradas não mudam.
          </p>

          <RemovalImpact
            combos={combos}
            hasError={hasImpactError}
            isLoading={isLoadingImpact}
            onRetry={handleRetry}
          />

          {formError ? (
            <p className='text-sm font-semibold text-destructive' role='alert'>
              {formError}
            </p>
          ) : null}

          <RemovalDialogFooter
            hasCombos={Boolean(combos?.length)}
            isConfirmDisabled={isPending || !combos}
            isPending={isPending}
            onCancel={() => onOpenChange(false)}
            onConfirm={() => void handleConfirm()}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
