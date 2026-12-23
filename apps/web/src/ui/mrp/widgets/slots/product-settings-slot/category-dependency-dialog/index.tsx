import type { ProductCategory } from '@balcato/core/mrp/domain/structures'

import { Button } from '@/ui/shadcn/button'
import { Dialog, DialogContent, DialogFooter } from '@/ui/shadcn/dialog'

import {
  useCategoryDependencyDialog,
  type CategoryDependencyDialogProps,
} from './use-category-dependency-dialog'
import { CategoryDependencyDialogBody } from './category-dependency-dialog-body'
import { CategoryDependencyDialogHeader } from './category-dependency-dialog-header'
import { SalePackagingBlock } from './sale-packaging-block'

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  ingredient: 'Ingrediente',
  manufacturable: 'Fabricável',
  portion: 'Porção',
  accompaniment: 'Acompanhamento',
  resale: 'Revenda',
}

export type { CategoryDependencyDialogProps }

export const CategoryDependencyDialog = (props: CategoryDependencyDialogProps) => {
  const {
    hasPackagingsError,
    isLoadingPackagings,
    isRefreshingPackagings,
    salePackagingDependency,
    salePackagings,
    handleDependencyAction,
    handleOpenChange,
    handleRetryPackagings,
    handleViewPackagings,
  } = useCategoryDependencyDialog(props)
  const label = CATEGORY_LABELS[props.category]

  return (
    <Dialog open={props.open} onOpenChange={handleOpenChange}>
      <DialogContent className='max-h-[calc(100vh-1rem)] overflow-y-auto data-open:animate-none sm:max-w-[560px]'>
        {salePackagingDependency ? (
          <SalePackagingBlock
            hasError={hasPackagingsError}
            isLoading={isLoadingPackagings}
            isRefreshing={Boolean(props.isRefreshing) || isRefreshingPackagings}
            onClose={() => handleOpenChange(false)}
            onRetry={handleRetryPackagings}
            onViewPackagings={handleViewPackagings}
            salePackagings={salePackagings}
          />
        ) : (
          <>
            <CategoryDependencyDialogHeader label={label} {...props} />
            <CategoryDependencyDialogBody
              {...props}
              onDependencyAction={handleDependencyAction}
            />
            <DialogFooter>
              <Button
                disabled={props.isPending}
                onClick={() => handleOpenChange(false)}
                type='button'
                variant='outline'
              >
                {props.canRemove ? 'Cancelar' : 'Entendi'}
              </Button>
              {props.canRemove && !props.isLoading && !props.error ? (
                <Button
                  disabled={props.isPending}
                  onClick={props.onConfirm}
                  type='button'
                >
                  {props.isPending ? 'Removendo…' : 'Remover categoria'}
                </Button>
              ) : null}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
