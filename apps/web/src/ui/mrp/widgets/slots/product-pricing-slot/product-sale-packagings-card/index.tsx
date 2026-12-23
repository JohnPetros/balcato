import type { Brand, SalePackaging } from '@balcato/core/mrp/domain/entities'
import type { ProductPricingDetails } from '@balcato/core/mrp/domain/structures'

import { ByBrandSalePackagings } from './by-brand-sale-packagings'
import { SalePackagingsHeader } from './sale-packagings-header'
import { SinglePriceRow } from './single-price-row'
import { SingleSalePackagings } from './single-sale-packagings'
import { useProductSalePackagingsCard } from './use-product-sale-packagings-card'

export type ProductSalePackagingsCardProps = {
  canManage: boolean
  details: ProductPricingDetails
  onAdd: (brand: Brand | undefined, target: HTMLElement) => void
  onEdit: (
    salePackaging: SalePackaging,
    brand: Brand | undefined,
    target: HTMLElement,
  ) => void
  onRemove: (salePackaging: SalePackaging, target: HTMLElement) => void
  productId: string
}

export const ProductSalePackagingsCard = ({
  canManage,
  details,
  onAdd,
  onEdit,
  onRemove,
  productId,
}: ProductSalePackagingsCardProps) => {
  const {
    isByBrand,
    isSinglePrice,
    lists,
    singleList,
    pendingStatuses,
    handleAddSingle,
    handleAddPackaging,
    handleHeaderAdd,
    handleEditSingle,
    handleStatusChange,
  } = useProductSalePackagingsCard({ canManage, details, onAdd, onEdit, productId })
  const tableProps = {
    canManage,
    onRemove,
    onStatusChange: handleStatusChange,
    pendingStatuses,
    unit: details.product.unit,
  }

  return (
    <section
      aria-labelledby='sale-packagings-title'
      className='grid scroll-mt-4 gap-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-foreground/5 sm:p-6'
      id='sale-packagings'
      tabIndex={-1}
    >
      <SalePackagingsHeader
        canManage={canManage}
        isByBrand={isByBrand}
        isSinglePrice={isSinglePrice}
        lists={lists}
        onAdd={handleHeaderAdd}
        unit={details.product.unit}
      />
      {isByBrand ? (
        <ByBrandSalePackagings
          {...tableProps}
          lists={lists}
          onAdd={onAdd}
          onEdit={onEdit}
          productId={productId}
        />
      ) : isSinglePrice ? (
        <SinglePriceRow
          accessibleLabel='Preço de revenda'
          onAddPackaging={handleAddPackaging}
          onStatusChange={handleStatusChange}
          pendingStatus={pendingStatuses[singleList[0]?.id ?? '']}
          productId={productId}
          salePackaging={singleList[0]}
        />
      ) : (
        <SingleSalePackagings
          {...tableProps}
          onAdd={handleAddSingle}
          onEdit={handleEditSingle}
          salePackagings={singleList}
        />
      )}
    </section>
  )
}
