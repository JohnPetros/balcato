import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SalePackagingFaker } from '@balcato/core/mrp/domain/entities/fakers'

import { useRegisterSalePackagingAction } from '@/ui/mrp/hooks/use-register-sale-packaging-action'
import { useUpdateSalePackagingAction } from '@/ui/mrp/hooks/use-update-sale-packaging-action'
import { useToast } from '@/ui/shared/hooks/use-toast'

import { useSinglePriceRow } from '../use-single-price-row'

vi.mock('@/ui/mrp/hooks/use-register-sale-packaging-action', () => ({
  useRegisterSalePackagingAction: vi.fn(),
}))
vi.mock('@/ui/mrp/hooks/use-update-sale-packaging-action', () => ({
  useUpdateSalePackagingAction: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-toast', () => ({ useToast: vi.fn() }))

const registerSalePackaging = vi.fn()
const updateSalePackaging = vi.fn()
const showErrorToast = vi.fn()
const UNIT = SalePackagingFaker.fake({ id: 'unit', name: 'Unidade', price: 4 })

async function typeAndLeave(
  value: string,
  salePackaging?: typeof UNIT,
  brandId?: string,
) {
  const { result } = renderHook(() =>
    useSinglePriceRow({ brandId, productId: 'product-1', salePackaging }),
  )
  act(() => result.current.handleChange(value))
  await act(() => result.current.handleBlur())
  return result
}

describe('useSinglePriceRow', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(useRegisterSalePackagingAction).mockReturnValue({
      registerSalePackaging,
    } as never)
    vi.mocked(useUpdateSalePackagingAction).mockReturnValue({
      updateSalePackaging,
    } as never)
    vi.mocked(useToast).mockReturnValue({ showErrorToast } as never)
  })

  it('registers the first price as a Unidade of quantity 1', async () => {
    await typeAndLeave('4,50', undefined, 'brand-1')

    expect(registerSalePackaging).toHaveBeenCalledExactlyOnceWith({
      brandId: 'brand-1',
      input: { name: 'Unidade', quantity: 1, price: 4.5 },
    })
    expect(updateSalePackaging).not.toHaveBeenCalled()
  })

  it('updates the price of the existing Unidade', async () => {
    await typeAndLeave('5', UNIT)

    expect(updateSalePackaging).toHaveBeenCalledExactlyOnceWith({
      salePackagingId: 'unit',
      input: { price: 5 },
    })
  })

  it('keeps the saved price when the field is left empty', async () => {
    const result = await typeAndLeave('', UNIT)

    expect(result.current.value).toBe('4,00')
    expect(updateSalePackaging).not.toHaveBeenCalled()
  })

  it('shows a validation error without saving an invalid price', async () => {
    const result = await typeAndLeave('abc', UNIT)

    expect(result.current.error).toBeDefined()
    expect(updateSalePackaging).not.toHaveBeenCalled()
  })

  it('keeps the typed price and warns when saving fails', async () => {
    updateSalePackaging.mockRejectedValue(new Error('Falhou'))
    const result = await typeAndLeave('5', UNIT)

    expect(result.current.value).toBe('5')
    expect(showErrorToast).toHaveBeenCalledExactlyOnceWith('Falhou')
  })

  it('does not save a price that did not change', async () => {
    const result = await typeAndLeave('4,00', UNIT)

    expect(updateSalePackaging).not.toHaveBeenCalled()
    expect(result.current.value).toBe('4,00')
  })

  it('saves once while a save is pending', async () => {
    let resolve: () => void = () => undefined
    registerSalePackaging.mockReturnValue(
      new Promise<void>((done) => {
        resolve = done
      }),
    )
    const { result } = renderHook(() => useSinglePriceRow({ productId: 'product-1' }))
    act(() => result.current.handleChange('4,50'))

    act(() => void result.current.handleBlur())
    expect(result.current.isSaving).toBe(true)
    act(() => void result.current.handleBlur())

    expect(registerSalePackaging).toHaveBeenCalledTimes(1)
    await act(async () => resolve())
    expect(result.current.isSaving).toBe(false)
  })
})
