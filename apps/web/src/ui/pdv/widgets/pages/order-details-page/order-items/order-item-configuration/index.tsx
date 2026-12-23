import type { OrderDetails } from '@balcato/core/pdv/domain/structures'

export type OrderItemConfigurationProps = {
  line: OrderDetails['lines'][number]
  unitPrice: string
}

export const OrderItemConfiguration = ({
  line,
  unitPrice,
}: OrderItemConfigurationProps) => {
  const configuration = [line.size?.name, line.brand?.name, line.salePackaging?.name]
    .filter(Boolean)
    .join(' · ')

  return (
    <p className='mt-1 break-words text-xs text-muted-foreground'>
      {configuration || 'Configuração padrão'}
      <span className='sm:hidden'>
        {' · '}
        {line.quantity} × {unitPrice}
      </span>
    </p>
  )
}
