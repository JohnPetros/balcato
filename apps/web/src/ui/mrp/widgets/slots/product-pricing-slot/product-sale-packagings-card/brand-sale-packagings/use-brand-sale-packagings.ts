import type { Brand, SalePackaging } from '@balcato/core/mrp/domain/entities'

import { isSinglePriceList } from '../is-single-price-list'

export type UseBrandSalePackagingsProps = {
  brand: Brand | undefined
  canManage: boolean
  onAdd: (brand: Brand | undefined, target: HTMLElement) => void
  salePackagings: readonly SalePackaging[]
}

export function useBrandSalePackagings({
  brand,
  canManage,
  onAdd,
  salePackagings,
}: UseBrandSalePackagingsProps) {
  const count = salePackagings.length
  const inactiveCount = salePackagings.filter((item) => !item.isActive).length
  const total = `${count} ${count === 1 ? 'embalagem' : 'embalagens'}`
  const inactive = `${inactiveCount} ${inactiveCount === 1 ? 'inativa' : 'inativas'}`

  return {
    isEmpty: count === 0,
    // Operators only read, so they always see the packaging table.
    isSinglePrice: canManage && isSinglePriceList(salePackagings),
    summary: inactiveCount === 0 ? total : `${total} · ${inactive}`,
    handleAdd: canManage ? (target: HTMLElement) => onAdd(brand, target) : undefined,
  }
}
