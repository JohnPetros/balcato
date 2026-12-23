import { Button } from '@/ui/shadcn/button'
import { DialogFooter } from '@/ui/shadcn/dialog'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type SalePackagingDialogFooterProps = {
  isEdit: boolean
  isPending: boolean
  onCancel: () => void
}

function getSubmitLabel(isEdit: boolean, isPending: boolean) {
  if (isPending) return 'Salvando…'

  return isEdit ? 'Salvar alterações' : 'Adicionar embalagem'
}

export const SalePackagingDialogFooter = ({
  isEdit,
  isPending,
  onCancel,
}: SalePackagingDialogFooterProps) => (
  <DialogFooter className='border-t-0 bg-transparent p-0 pt-1'>
    <Button
      className='min-h-11'
      disabled={isPending}
      onClick={onCancel}
      type='button'
      variant='outline'
    >
      Cancelar
    </Button>
    <Button className='min-h-11' disabled={isPending} type='submit'>
      <Icon name={isEdit ? 'check' : 'plus'} />
      {getSubmitLabel(isEdit, isPending)}
    </Button>
  </DialogFooter>
)
