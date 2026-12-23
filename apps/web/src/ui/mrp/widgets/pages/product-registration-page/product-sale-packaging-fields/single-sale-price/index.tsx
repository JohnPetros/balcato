import { Button } from '@/ui/shadcn/button'
import { Card, CardContent } from '@/ui/shadcn/card'
import { Icon } from '@/ui/shared/widgets/components/icon'

import type {
  ProductSalePackagingFieldsModel,
  SalePackagingDraft,
} from '../../use-product-registration-page'
import { ADD_SALE_PACKAGING_BUTTON_ID } from '../../use-sale-packaging-fields'
import { SalePackagingField } from '../sale-packaging-row/sale-packaging-field'

export type SingleSalePriceProps = ProductSalePackagingFieldsModel & {
  salePackaging: SalePackagingDraft
}

export const SingleSalePrice = ({
  isAccompanimentSelected,
  onAddSalePackaging,
  onSalePackagingChange,
  salePackaging,
  salePackagingErrors,
  unit,
}: SingleSalePriceProps) => (
  <Card className='py-0'>
    <CardContent className='grid gap-3 p-3.5'>
      <h2 className='text-sm font-extrabold'>Preço de revenda</h2>
      <div className='sm:max-w-50'>
        <SalePackagingField
          accessibleLabel='Preço de revenda'
          error={salePackagingErrors[0]?.price}
          id={`product-${salePackaging.id}-price`}
          label='Preço'
          onChange={(price) => onSalePackagingChange(salePackaging.id, { price })}
          placeholder='0,00'
          prefixText='R$'
          value={salePackaging.price}
        />
      </div>
      <p className='text-xs text-muted-foreground'>
        Opcional. Cada venda baixa 1 {unit} do estoque. Sem preço,{' '}
        {isAccompanimentSelected
          ? 'o produto não é vendido como revenda no PDV.'
          : 'o produto fica indisponível no PDV.'}
      </p>
      <Button
        className='min-h-11 justify-self-start border-0 px-0 text-xs font-bold text-primary'
        id={ADD_SALE_PACKAGING_BUTTON_ID}
        onClick={onAddSalePackaging}
        type='button'
        variant='link'
      >
        <Icon className='size-3.5' name='plus' /> Vender também em pacotes ou caixas
      </Button>
    </CardContent>
  </Card>
)
