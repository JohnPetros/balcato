import { Button } from '@/ui/shadcn/button'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type SalePackagingsEmptyStateProps = {
  description: string
  onAdd?: (target: HTMLElement) => void
}

export const SalePackagingsEmptyState = ({
  description,
  onAdd,
}: SalePackagingsEmptyStateProps) => (
  <div className='grid justify-items-center gap-1 rounded-xl border border-dashed border-border p-6 text-center'>
    <p className='font-extrabold'>Nenhuma embalagem de venda</p>
    <p className='max-w-xl text-sm text-muted-foreground'>{description}</p>
    {onAdd ? (
      <Button
        className='mt-2 min-h-11'
        onClick={(event) => onAdd(event.currentTarget)}
        type='button'
      >
        <Icon name='plus' /> Adicionar embalagem
      </Button>
    ) : null}
  </div>
)
