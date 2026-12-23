import type { ProductSalePackagingFieldsModel } from '../use-product-registration-page'
import { SalePackagingList } from './sale-packaging-list'
import { SingleSalePrice } from './single-sale-price'
import { useProductSalePackagingFields } from './use-product-sale-packaging-fields'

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
