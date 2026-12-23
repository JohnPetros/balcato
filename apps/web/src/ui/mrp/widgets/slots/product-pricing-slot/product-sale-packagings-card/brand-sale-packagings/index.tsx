import type { Brand, SalePackaging } from '@balcato/core/mrp/domain/entities'
import type { SalePackagingPricing } from '@balcato/core/mrp/domain/structures'

import { BrandHeading } from '../brand-heading'
import { SalePackagingsEmptyState } from '../sale-packagings-empty-state'
import { SinglePriceRow } from '../single-price-row'
import {
  SalePackagingsTable,
  type SalePackagingsTableProps,
} from '../sale-packagings-table'
import { AddPackagingButton } from './add-packaging-button'
import { useBrandSalePackagings } from './use-brand-sale-packagings'

export type BrandSalePackagingsProps = Omit<
  SalePackagingsTableProps,
  'label' | 'salePackagings' | 'onEdit'
> & {
  isTableRow?: boolean
  list: SalePackagingPricing
  onAdd: (brand: Brand | undefined, target: HTMLElement) => void
  onEdit: (
    salePackaging: SalePackaging,
    brand: Brand | undefined,
    target: HTMLElement,
  ) => void
  productId: string
}

export const BrandSalePackagings = ({
  isTableRow,
  list: { brand, isPrimaryBrand, salePackagings },
  onAdd,
  onEdit,
  productId,
  ...tableProps
}: BrandSalePackagingsProps) => {
  const { isEmpty, isSinglePrice, summary, handleAdd } = useBrandSalePackagings({
    brand,
    canManage: tableProps.canManage,
    onAdd,
    salePackagings,
  })

  if (isSinglePrice) {
    return (
      <section
        aria-label={brand?.name}
        className={
          isTableRow
            ? 'border-border/60 px-4 py-3 xl:px-5 [section+&]:border-t'
            : 'rounded-xl border border-border/60 p-4'
        }
      >
        <SinglePriceRow
          accessibleLabel={`Preço de revenda de ${brand?.name}`}
          brandId={brand?.id}
          isTableRow={isTableRow}
          onAddPackaging={(target) => onAdd(brand, target)}
          onStatusChange={tableProps.onStatusChange}
          pendingStatus={tableProps.pendingStatuses[salePackagings[0]?.id ?? '']}
          productId={productId}
          salePackaging={salePackagings[0]}
        >
          <BrandHeading
            brand={brand}
            className='sm:flex-1'
            isEmpty={isEmpty}
            isPrimaryBrand={isPrimaryBrand}
          />
        </SinglePriceRow>
      </section>
    )
  }

  return (
    <section aria-label={brand?.name} className='grid gap-3'>
      <BrandHeading brand={brand} isEmpty={isEmpty} isPrimaryBrand={isPrimaryBrand}>
        {isEmpty ? null : (
          <span className='text-sm text-muted-foreground'>{summary}</span>
        )}
        {handleAdd && !isEmpty ? <AddPackagingButton onAdd={handleAdd} /> : null}
      </BrandHeading>
      {isEmpty ? (
        <SalePackagingsEmptyState
          description={`A ${brand?.name} só aparece no PDV depois de ter uma embalagem ativa, com nome, quantidade e preço.`}
          onAdd={handleAdd}
        />
      ) : (
        <SalePackagingsTable
          {...tableProps}
          label={`Embalagens de venda de ${brand?.name}`}
          onEdit={(salePackaging, target) => onEdit(salePackaging, brand, target)}
          salePackagings={salePackagings}
        />
      )}
    </section>
  )
}
