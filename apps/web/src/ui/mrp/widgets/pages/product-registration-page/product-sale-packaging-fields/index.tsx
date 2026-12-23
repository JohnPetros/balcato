import { Button } from '@/ui/shadcn/button'
import { Card, CardContent } from '@/ui/shadcn/card'
import { Icon } from '@/ui/shared/widgets/components/icon'

import type { ProductSalePackagingFieldsModel } from '../use-product-registration-page'
import { ADD_SALE_PACKAGING_BUTTON_ID } from '../use-sale-packaging-fields'
import { SalePackagingRow } from './sale-packaging-row'
import { SingleSalePrice } from './single-sale-price'
import { useProductSalePackagingFields } from './use-product-sale-packaging-fields'

const HINT_PREFIX =
  'Opcional. Cada venda baixa do estoque a quantidade da embalagem. Sem uma embalagem ativa,'

export type ProductSalePackagingFieldsProps = ProductSalePackagingFieldsModel

export const ProductSalePackagingFields = (props: ProductSalePackagingFieldsProps) => {
  const { isSinglePrice } = useProductSalePackagingFields(props.salePackagings)
  const [first] = props.salePackagings

  return isSinglePrice && first ? (
    <SingleSalePrice {...props} salePackaging={first} />
  ) : (
    <SalePackagingList {...props} />
  )
}

const SalePackagingList = ({
  isAccompanimentSelected,
  onAddSalePackaging,
  onRemoveSalePackaging,
  onSalePackagingChange,
  salePackagingErrors,
  salePackagings,
  unit,
}: ProductSalePackagingFieldsProps) => (
  <Card className='py-0'>
    <CardContent className='grid gap-3 p-3.5'>
      <div className='grid gap-0.5'>
        <h2 className='text-sm font-extrabold'>Embalagens de venda e preços</h2>
        <p className='text-xs text-muted-foreground'>
          {HINT_PREFIX}{' '}
          {isAccompanimentSelected
            ? 'o produto não é vendido como revenda no PDV.'
            : 'o produto fica indisponível no PDV.'}
        </p>
      </div>
      {salePackagings.map((salePackaging, index) => (
        <SalePackagingRow
          errors={salePackagingErrors[index]}
          index={index}
          key={salePackaging.id}
          onChange={onSalePackagingChange}
          onRemove={onRemoveSalePackaging}
          salePackaging={salePackaging}
          unit={unit}
        />
      ))}
      <Button
        className='min-h-11 justify-self-start text-xs font-bold text-primary'
        id={ADD_SALE_PACKAGING_BUTTON_ID}
        onClick={onAddSalePackaging}
        size='sm'
        type='button'
        variant='outline'
      >
        <Icon className='size-3.5' name='plus' /> Adicionar embalagem
      </Button>
    </CardContent>
  </Card>
)
