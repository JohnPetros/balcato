import { Button } from '@/ui/shadcn/button'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type AddPackagingButtonProps = {
  onAdd: (target: HTMLElement) => void
}

export const AddPackagingButton = ({ onAdd }: AddPackagingButtonProps) => (
  <Button
    className='ml-auto min-h-11 text-primary'
    onClick={(event) => onAdd(event.currentTarget)}
    size='sm'
    type='button'
    variant='outline'
  >
    <Icon name='plus' /> Adicionar embalagem
  </Button>
)
