import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/shadcn/dialog'
import { CATEGORY_SOFT_CLASSES } from '@/constants/product-category-colors'
import { CATEGORY_ICONS } from '@/constants/product-category-icons'
import { Badge } from '@/ui/shadcn/badge'
import { Button } from '@/ui/shadcn/button'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { cn } from '@/ui/shared/lib/utils'

import { ResaleOptionGroup } from './resale-option-group'
import { ResalePriceSummary } from './resale-price-summary'
import { ResaleQuantityField } from './resale-quantity-field'
import type { ResaleConfigurationDialogProps } from './use-resale-configuration-dialog'
import { useResaleConfigurationDialog } from './use-resale-configuration-dialog'

export type { ResaleConfigurationDialogProps }

const MISSING_CHOICE_ID = 'resale-missing-choice'

export const ResaleConfigurationDialog = (props: ResaleConfigurationDialogProps) => {
  const {
    brandId,
    brandMeta,
    brandOptions,
    canSubmit,
    isAvailable,
    isByBrand,
    missingChoiceReason,
    packagingMeta,
    packagingOptions,
    priceSummary,
    quantity,
    salePackagingId,
    singleOptionNote,
    writeOffNote,
    handleBrandChange,
    handleClose,
    handlePackagingChange,
    handleQuantityChange,
    handleSubmit,
  } = useResaleConfigurationDialog(props)
  const product = props.product

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      {product ? (
        <DialogContent className='flex max-h-[min(92vh,966px)] flex-col sm:!max-w-2xl'>
          <DialogHeader className='border-b border-border-soft p-6 pr-16'>
            <span
              className={cn(
                'grid size-11 place-items-center rounded-xl',
                CATEGORY_SOFT_CLASSES.resale,
              )}
            >
              <Icon name={CATEGORY_ICONS.resale} className='size-6' />
            </span>
            <div className='flex min-w-0 flex-col gap-1'>
              <div className='flex flex-wrap items-center gap-2'>
                <span className='text-[11px] font-extrabold tracking-wide text-category-resale uppercase'>
                  Revenda
                </span>
                <Badge
                  className={
                    isAvailable
                      ? 'bg-success-soft text-success'
                      : 'bg-danger-soft text-danger'
                  }
                >
                  <Icon name={isAvailable ? 'check' : 'circle-off'} />
                  {isAvailable ? 'Disponível' : 'Sem estoque'}
                </Badge>
              </div>
              <DialogTitle>{product.name}</DialogTitle>
              <DialogDescription>
                {isByBrand
                  ? 'Escolha a marca, a embalagem e a quantidade antes de adicionar.'
                  : 'Escolha a embalagem e a quantidade antes de adicionar.'}
              </DialogDescription>
            </div>
          </DialogHeader>
          <div className='min-h-0 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6'>
            {isByBrand ? (
              <ResaleOptionGroup
                id='resale-brand'
                meta={brandMeta}
                onValueChange={handleBrandChange}
                options={brandOptions}
                title='1. Marca'
                value={brandId}
              />
            ) : null}
            <ResaleOptionGroup
              id='resale-packaging'
              meta={packagingMeta}
              onValueChange={handlePackagingChange}
              options={packagingOptions}
              placeholder='Escolha uma marca para ver as embalagens dela.'
              title={isByBrand ? '2. Embalagem' : '1. Embalagem'}
              value={salePackagingId}
            />
            {singleOptionNote ? (
              <p className='flex items-start gap-1.5 text-xs font-medium text-muted-foreground'>
                <Icon className='mt-px size-3.5 shrink-0' name='info' />
                {singleOptionNote}
              </p>
            ) : null}
            <ResaleQuantityField
              note={writeOffNote}
              onQuantityChange={handleQuantityChange}
              quantity={quantity}
              title={isByBrand ? '3. Quantidade' : '2. Quantidade'}
            />
            {priceSummary ? <ResalePriceSummary {...priceSummary} /> : null}
          </div>
          <DialogFooter className='sm:items-center'>
            {missingChoiceReason ? (
              <p
                className='order-last text-xs font-medium text-muted-foreground sm:order-none sm:mr-auto'
                id={MISSING_CHOICE_ID}
              >
                {missingChoiceReason}
              </p>
            ) : null}
            <Button
              className='h-11'
              onClick={handleClose}
              type='button'
              variant='outline'
            >
              Cancelar
            </Button>
            <Button
              aria-describedby={missingChoiceReason ? MISSING_CHOICE_ID : undefined}
              className='h-11'
              disabled={!canSubmit}
              onClick={handleSubmit}
              type='button'
            >
              <Icon name='shopping-cart' />
              Adicionar ao carrinho
              {priceSummary ? ` · ${priceSummary.subtotalLabel}` : null}
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  )
}
