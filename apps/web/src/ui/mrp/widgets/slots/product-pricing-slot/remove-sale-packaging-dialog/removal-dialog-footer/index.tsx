import { Button } from '@/ui/shadcn/button'
import { DialogFooter } from '@/ui/shadcn/dialog'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type RemovalDialogFooterProps = {
  hasCombos: boolean
  isConfirmDisabled: boolean
  isPending: boolean
  onCancel: () => void
  onConfirm: () => void
}

function getConfirmLabel(hasCombos: boolean, isPending: boolean) {
  if (isPending) return 'Removendo…'

  return hasCombos ? 'Remover e desativar combos' : 'Remover embalagem'
}

export const RemovalDialogFooter = ({
  hasCombos,
  isConfirmDisabled,
  isPending,
  onCancel,
  onConfirm,
}: RemovalDialogFooterProps) => (
  <DialogFooter className='border-t-0 bg-transparent p-0 pt-2'>
    <Button
      className='min-h-11'
      disabled={isPending}
      onClick={onCancel}
      type='button'
      variant='outline'
    >
      Cancelar
    </Button>
    <Button
      className='min-h-11 bg-destructive text-destructive-foreground shadow-destructive hover:bg-destructive/80'
      disabled={isConfirmDisabled}
      onClick={onConfirm}
      type='button'
    >
      <Icon name='trash-2' />
      {getConfirmLabel(hasCombos, isPending)}
    </Button>
  </DialogFooter>
)
