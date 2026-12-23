import { SalesCatalogProductFaker } from '@balcato/core/pdv/domain/structures/fakers'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useResaleConfigurationDialog } from '../use-resale-configuration-dialog'

const product = SalesCatalogProductFaker.fake({
  productId: 'product-resale',
  name: 'Pote pronto',
  stockControl: 'by-brand',
  salePackagings: [],
  resaleBrands: [
    {
      brandId: 'brand-1',
      name: 'Marca',
      isActive: true,
      isAvailable: true,
      salePackagings: [
        {
          salePackagingId: 'unit',
          name: 'Unidade',
          quantity: 1,
          basePrice: 15,
          isActive: true,
          isAvailable: true,
        },
        {
          salePackagingId: 'box',
          name: 'Caixa',
          quantity: 12,
          basePrice: 150,
          isActive: true,
          isAvailable: true,
        },
      ],
    },
  ],
})

describe('useResaleConfigurationDialog', () => {
  it('preserves an existing line while editing', () => {
    const onSave = vi.fn()
    const { result } = renderHook(() =>
      useResaleConfigurationDialog({
        initialLine: {
          accompanimentIds: [],
          brandId: 'brand-1',
          kind: 'resale',
          productId: 'product-resale',
          quantity: 3,
          salePackagingId: 'box',
        },
        isOpen: true,
        onOpenChange: vi.fn(),
        onSave,
        product,
      }),
    )

    act(() => result.current.handleSubmit())

    expect(onSave).toHaveBeenCalledWith({
      accompanimentIds: [],
      brandId: 'brand-1',
      kind: 'resale',
      productId: 'product-resale',
      quantity: 3,
      salePackagingId: 'box',
    })
  })

  it('emits nothing until a brand and a packaging are chosen', () => {
    const onSave = vi.fn()
    const onOpenChange = vi.fn()
    const { result } = renderHook(() =>
      useResaleConfigurationDialog({ isOpen: true, onOpenChange, onSave, product }),
    )

    act(() => result.current.handleSubmit())
    act(() => result.current.handleBrandChange('brand-1'))
    act(() => result.current.handleSubmit())

    expect(result.current.brandId).toBe('brand-1')
    expect(result.current.salePackagingId).toBeUndefined()
    expect(result.current.canSubmit).toBe(false)
    expect(onSave).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('keeps the quantity a whole number from 1 to 999', () => {
    const { result } = renderHook(() =>
      useResaleConfigurationDialog({
        isOpen: true,
        onOpenChange: vi.fn(),
        onSave: vi.fn(),
        product,
      }),
    )

    act(() => result.current.handleQuantityChange(0))
    expect(result.current.quantity).toBe(1)
    act(() => result.current.handleQuantityChange(2.5))
    expect(result.current.quantity).toBe(2)
    act(() => result.current.handleQuantityChange(1000))
    expect(result.current.quantity).toBe(999)
  })
})
