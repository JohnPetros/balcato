import type { UseFormRegister } from 'react-hook-form'

import type {
  ProductRegistrationFieldErrors,
  ProductRegistrationFormValues,
} from '../../use-product-registration-page'
import { SalePriceField } from './sale-price-field'

export type ProductSalePriceFieldsProps = {
  accompanimentPrice: string
  fieldErrors: ProductRegistrationFieldErrors
  isAccompanimentPriceVisible: boolean
  onAccompanimentPriceChange: (value: string) => void
  register: UseFormRegister<ProductRegistrationFormValues>
}

export const ProductSalePriceFields = (props: ProductSalePriceFieldsProps) => {
  if (!props.isAccompanimentPriceVisible) return null

  return (
    <div className='grid gap-3 sm:grid-cols-2'>
      <SalePriceField
        error={props.fieldErrors.accompanimentPrice}
        idPrefix='accompaniment-price'
        label='Preço como acompanhamento'
        name='accompanimentPrice'
        onChange={props.onAccompanimentPriceChange}
        register={props.register}
        value={props.accompanimentPrice}
      />
    </div>
  )
}
