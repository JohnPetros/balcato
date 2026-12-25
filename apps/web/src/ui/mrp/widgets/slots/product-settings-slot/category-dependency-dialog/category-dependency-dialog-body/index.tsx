import type { ProductCategoryDependency } from '@balcato/core/mrp/domain/structures'

import { Button } from '@/ui/shadcn/button'
import { Skeleton } from '@/ui/shadcn/skeleton'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { DependencyItem } from '../dependency-item'
import type { CategoryDependencyDialogProps } from '../use-category-dependency-dialog'

export type CategoryDependencyDialogBodyProps = Pick<
  CategoryDependencyDialogProps,
  'canRemove' | 'dependencies' | 'error' | 'isLoading' | 'onRetry'
> & {
  onDependencyAction: (dependency: ProductCategoryDependency) => void
}

export const CategoryDependencyDialogBody = ({
  canRemove,
  dependencies,
  error,
  isLoading,
  onDependencyAction,
  onRetry,
}: CategoryDependencyDialogBodyProps) => (
  <div className='grid gap-4 p-4 sm:p-6'>
    {isLoading ? (
      <div
        aria-label='Carregando vínculos da categoria'
        className='grid gap-3'
        role='status'
      >
        <Skeleton className='h-12 rounded-xl' />
        <Skeleton className='h-12 rounded-xl' />
      </div>
    ) : null}
    {error ? (
      <div
        className='grid gap-3 rounded-xl bg-danger/10 p-4 text-sm text-danger'
        role='alert'
      >
        <div className='flex items-start gap-2'>
          <Icon className='mt-0.5 size-4 shrink-0' name='triangle-alert' />
          <span>{error}</span>
        </div>
        <Button className='w-fit' onClick={onRetry} type='button' variant='outline'>
          Tentar novamente
        </Button>
      </div>
    ) : null}
    {!isLoading && !error && dependencies.length > 0 ? (
      <ul aria-label='Cadastros relacionados' className='grid gap-2'>
        {dependencies.map((dependency) => (
          <DependencyItem
            canRemove={canRemove}
            dependency={dependency}
            key={`${dependency.kind}-${dependency.productId}`}
            onAction={() => onDependencyAction(dependency)}
          />
        ))}
      </ul>
    ) : null}
    {!isLoading && !error && canRemove ? (
      <p className='rounded-xl bg-muted p-3 text-sm text-muted-foreground'>
        Nenhum vínculo impede a remoção. Esta ação não remove histórico ou outros
        cadastros.
      </p>
    ) : null}
  </div>
)
