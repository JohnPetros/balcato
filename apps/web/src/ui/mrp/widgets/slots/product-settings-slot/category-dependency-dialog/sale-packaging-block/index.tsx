import { Button } from '@/ui/shadcn/button'
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/shadcn/dialog'
import { Skeleton } from '@/ui/shadcn/skeleton'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { QueryRefreshStatus } from '@/ui/shared/widgets/components/query-refresh-status'

import type { BlockingSalePackaging } from '../use-category-dependency-dialog'

export type SalePackagingBlockProps = {
  hasError: boolean
  isLoading: boolean
  isRefreshing: boolean
  onClose: () => void
  onRetry: () => void
  onViewPackagings: () => void
  salePackagings: readonly BlockingSalePackaging[]
}

export const SalePackagingBlock = ({
  hasError,
  isLoading,
  isRefreshing,
  onClose,
  onRetry,
  onViewPackagings,
  salePackagings,
}: SalePackagingBlockProps) => {
  const formatCurrency = useFormatCurrency()

  return (
    <>
      <DialogHeader className='grid gap-3 border-b border-border-soft p-4 pr-14 sm:p-6 sm:pr-14'>
        <span className='grid size-11 place-items-center rounded-xl bg-warning-soft text-warning'>
          <Icon className='size-5' name='triangle-alert' />
        </span>
        <div>
          <DialogTitle>Categoria Revenda em uso</DialogTitle>
          <DialogDescription className='mt-1'>
            Este produto tem embalagens de venda configuradas.
          </DialogDescription>
        </div>
      </DialogHeader>
      <QueryRefreshStatus isRefreshing={isRefreshing} />
      <div className='p-4 sm:p-6'>
        {isLoading ? (
          <div
            aria-label='Carregando embalagens de venda'
            className='grid gap-3'
            role='status'
          >
            <Skeleton className='h-9 rounded-xl' />
            <Skeleton className='h-9 rounded-xl' />
          </div>
        ) : hasError ? (
          <div
            className='grid gap-3 rounded-xl bg-danger/10 p-4 text-sm text-danger'
            role='alert'
          >
            <span>Não foi possível carregar as embalagens de venda.</span>
            <Button className='w-fit' onClick={onRetry} type='button' variant='outline'>
              Tentar novamente
            </Button>
          </div>
        ) : (
          <ul aria-label='Embalagens de venda' className='rounded-xl bg-muted py-1.5'>
            {salePackagings.map(({ brandName, id, name, price }) => (
              <li
                className='flex items-center gap-3 px-4 py-2 text-[13px] font-semibold'
                key={id}
              >
                <Icon
                  className='size-3.5 shrink-0 text-muted-foreground'
                  name='package'
                />
                <span className='min-w-0 break-words'>
                  {`${[brandName, name].filter(Boolean).join(' — ')} · ${formatCurrency(price)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <DialogFooter>
        <Button onClick={onViewPackagings} type='button' variant='outline'>
          <Icon className='size-4' name='tag' /> Ver embalagens
        </Button>
        <Button onClick={onClose} type='button'>
          Entendi
        </Button>
      </DialogFooter>
    </>
  )
}
