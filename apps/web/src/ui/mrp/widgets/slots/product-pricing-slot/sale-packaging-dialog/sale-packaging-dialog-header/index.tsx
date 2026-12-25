import { DialogDescription, DialogHeader, DialogTitle } from '@/ui/shadcn/dialog'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type SalePackagingDialogHeaderProps = {
  brandName?: string
  productName: string
  salePackagingName?: string
}

export const SalePackagingDialogHeader = ({
  brandName,
  productName,
  salePackagingName,
}: SalePackagingDialogHeaderProps) => {
  const isEdit = salePackagingName !== undefined

  return (
    <DialogHeader className='border-b border-border-soft p-5 pr-14 sm:p-6 sm:pr-14'>
      <div className='grid size-11 place-items-center rounded-xl bg-accent text-primary'>
        <Icon name={isEdit ? 'pencil' : 'package'} />
      </div>
      <DialogTitle className='mt-1'>
        {isEdit ? 'Editar' : 'Adicionar'} embalagem de venda
        {brandName ? ` da marca ${brandName}` : ''}
      </DialogTitle>
      <DialogDescription>
        {isEdit
          ? `${salePackagingName} de ${productName}.`
          : `Uma forma de vender ${productName} no PDV.`}
      </DialogDescription>
    </DialogHeader>
  )
}
