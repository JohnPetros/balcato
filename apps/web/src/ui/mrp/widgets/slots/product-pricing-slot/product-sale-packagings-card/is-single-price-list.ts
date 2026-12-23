import type { SalePackaging } from '@balcato/core/mrp/domain/entities'

import { isSingleUnitPackaging } from '@/ui/mrp/utils/is-single-unit-packaging'

export function isSinglePriceList(salePackagings: readonly SalePackaging[]) {
  const [first, ...others] = salePackagings
  if (!first) return true

  return others.length === 0 && isSingleUnitPackaging(first.name, first.quantity)
}
