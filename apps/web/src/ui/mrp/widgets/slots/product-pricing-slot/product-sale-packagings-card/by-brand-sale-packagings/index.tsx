import type { SalePackagingPricing } from '@balcato/core/mrp/domain/structures'

import { cn } from '@/ui/shared/lib/utils'

import {
  BrandSalePackagings,
  type BrandSalePackagingsProps,
} from '../brand-sale-packagings'
import { isSinglePriceList } from '../is-single-price-list'
import { PackagingsNote } from '../packagings-note'
import { SINGLE_PRICE_COLUMNS } from '../single-price-columns'

export type ByBrandSalePackagingsProps = Omit<BrandSalePackagingsProps, 'list'> & {
  lists: readonly SalePackagingPricing[]
}

export const ByBrandSalePackagings = ({
  lists,
  ...brandProps
}: ByBrandSalePackagingsProps) => {
  if (lists.length === 0) {
    return (
      <div className='rounded-xl border border-dashed border-border bg-muted/30 p-6'>
        <h3 className='font-extrabold'>Nenhuma marca cadastrada</h3>
        <p className='mt-1 text-sm text-muted-foreground'>
          Cadastre uma marca em Estoque antes de configurar a revenda por marca.
        </p>
      </div>
    )
  }

  // With one price per brand, the brands make a single table.
  const isPriceTable =
    brandProps.canManage && lists.every((list) => isSinglePriceList(list.salePackagings))
  const brands = lists.map((list) => (
    <BrandSalePackagings
      {...brandProps}
      isTableRow={isPriceTable}
      key={list.brand?.id ?? 'missing-brand'}
      list={list}
    />
  ))

  return (
    <>
      {isPriceTable ? (
        <div className='overflow-hidden rounded-xl border border-border/60'>
          <div
            aria-hidden='true'
            className={cn(
              'hidden border-b border-border/60 bg-muted px-5 py-3 text-[11px] font-semibold uppercase text-muted-foreground xl:grid',
              SINGLE_PRICE_COLUMNS,
            )}
          >
            <span>Marca</span>
            <span>Preço</span>
            <span>Status</span>
          </div>
          {brands}
        </div>
      ) : (
        brands
      )}
      <PackagingsNote>
        A embalagem de venda é independente da embalagem de compra da marca, que fica na
        aba Estoque e não muda o preço nem a baixa da venda.
      </PackagingsNote>
    </>
  )
}
