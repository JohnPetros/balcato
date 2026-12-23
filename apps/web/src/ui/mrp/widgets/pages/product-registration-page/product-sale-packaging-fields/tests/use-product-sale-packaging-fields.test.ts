import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { SalePackagingDraft } from '../../use-product-registration-page'
import { useProductSalePackagingFields } from '../use-product-sale-packaging-fields'

const UNIT: SalePackagingDraft = {
  id: 'sale-packaging-0',
  name: 'Unidade',
  quantity: '1',
  price: '',
  isSuggested: true,
}
const PACK: SalePackagingDraft = {
  id: 'sale-packaging-1',
  name: 'Pack com 6',
  quantity: '6',
  price: '20,00',
  isSuggested: false,
}

function renderView(initial: SalePackagingDraft[]) {
  return renderHook(
    ({ salePackagings }) => useProductSalePackagingFields(salePackagings),
    { initialProps: { salePackagings: initial } },
  )
}

describe('useProductSalePackagingFields', () => {
  afterEach(cleanup)

  it('shows the single price for a lone Unidade and the rows once one is added', () => {
    const { result, rerender } = renderView([UNIT])
    expect(result.current.isSinglePrice).toBe(true)

    rerender({ salePackagings: [UNIT, PACK] })

    expect(result.current.isSinglePrice).toBe(false)
  })

  it('returns to the single price when only the unit row is left', () => {
    const { result, rerender } = renderView([UNIT, PACK])

    rerender({ salePackagings: [UNIT] })

    expect(result.current.isSinglePrice).toBe(true)
  })

  it('keeps the rows while a typed name and quantity pass through one unit', () => {
    const typed = { ...PACK, name: 'Unidade', quantity: '' }
    const { result, rerender } = renderView([typed])

    rerender({ salePackagings: [{ ...typed, quantity: '1' }] })

    expect(result.current.isSinglePrice).toBe(false)
  })

  it('shows the rows when every row was removed', () => {
    const { result } = renderView([])

    expect(result.current.isSinglePrice).toBe(false)
  })
})
