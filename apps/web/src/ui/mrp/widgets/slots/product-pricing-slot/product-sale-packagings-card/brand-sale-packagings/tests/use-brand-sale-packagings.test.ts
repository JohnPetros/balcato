import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BrandFaker, SalePackagingFaker } from '@balcato/core/mrp/domain/entities/fakers'

import { useBrandSalePackagings } from '../use-brand-sale-packagings'

const BRAND = BrandFaker.fake({ id: 'kibon', name: 'Kibon' })
const UNIT = SalePackagingFaker.fake({ id: 'unit', name: 'Unidade', quantity: 1 })
const BALE = SalePackagingFaker.fake({ id: 'bale', quantity: 12, isActive: false })

describe('useBrandSalePackagings', () => {
  afterEach(cleanup)

  it.each([
    [[UNIT], '1 embalagem'],
    [[UNIT, BALE], '2 embalagens · 1 inativa'],
    [[BALE, { ...BALE, id: 'box' }], '2 embalagens · 2 inativas'],
  ])('summarizes the packagings', (salePackagings, summary) => {
    const { result } = renderHook(() =>
      useBrandSalePackagings({
        brand: BRAND,
        canManage: true,
        onAdd: vi.fn(),
        salePackagings,
      }),
    )

    expect(result.current.summary).toBe(summary)
  })

  it('offers the single price and the add action to a Manager', () => {
    const onAdd = vi.fn()
    const { result } = renderHook(() =>
      useBrandSalePackagings({
        brand: BRAND,
        canManage: true,
        onAdd,
        salePackagings: [],
      }),
    )
    const target = document.createElement('button')

    result.current.handleAdd?.(target)

    expect(result.current.isEmpty).toBe(true)
    expect(result.current.isSinglePrice).toBe(true)
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(BRAND, target)
  })

  it('gives an Operator no add action and no single price', () => {
    const { result } = renderHook(() =>
      useBrandSalePackagings({
        brand: BRAND,
        canManage: false,
        onAdd: vi.fn(),
        salePackagings: [UNIT],
      }),
    )

    expect(result.current.handleAdd).toBeUndefined()
    expect(result.current.isSinglePrice).toBe(false)
  })
})
