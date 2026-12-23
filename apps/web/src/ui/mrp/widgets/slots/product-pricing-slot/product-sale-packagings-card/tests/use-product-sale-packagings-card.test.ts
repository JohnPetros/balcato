import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useUpdateSalePackagingAction } from '@/ui/mrp/hooks/use-update-sale-packaging-action'
import { useToast } from '@/ui/shared/hooks/use-toast'

import { useProductSalePackagingsCard } from '../use-product-sale-packagings-card'

vi.mock('@/ui/mrp/hooks/use-update-sale-packaging-action', () => ({
  useUpdateSalePackagingAction: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-toast', () => ({ useToast: vi.fn() }))

const useUpdateSalePackagingActionMock = vi.mocked(useUpdateSalePackagingAction)
const useToastMock = vi.mocked(useToast)
const updateSalePackaging = vi.fn()
const showErrorToast = vi.fn()

describe('useProductSalePackagingsCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useUpdateSalePackagingActionMock.mockReturnValue({
      error: null,
      isPending: false,
      updateSalePackaging,
    })
    useToastMock.mockReturnValue({
      showErrorToast,
      showInfoToast: vi.fn(),
      showWarningToast: vi.fn(),
    })
  })

  afterEach(cleanup)

  it('sends one status change and exposes it until the request settles', async () => {
    let resolve: (value: unknown) => void = () => undefined
    updateSalePackaging.mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const { result } = renderHook(() => useProductSalePackagingsCard('product-1'))

    act(() => void result.current.handleStatusChange('pack', false))
    expect(result.current.pendingStatuses).toEqual({ pack: false })
    act(() => void result.current.handleStatusChange('pack', true))

    expect(useUpdateSalePackagingActionMock).toHaveBeenCalledWith('product-1')
    expect(updateSalePackaging).toHaveBeenCalledExactlyOnceWith({
      salePackagingId: 'pack',
      input: { isActive: false },
    })

    await act(async () => resolve(undefined))
    expect(result.current.pendingStatuses).toEqual({})
    expect(showErrorToast).not.toHaveBeenCalled()
  })

  it.each([
    [
      'the server message',
      new Error('Embalagem não encontrada.'),
      'Embalagem não encontrada.',
    ],
    [
      'a fallback message',
      'unknown',
      'Não foi possível alterar o status da embalagem. Tente novamente.',
    ],
  ])('reverts and reports %s when the change fails', async (_name, failure, message) => {
    updateSalePackaging.mockRejectedValue(failure)
    const { result } = renderHook(() => useProductSalePackagingsCard('product-1'))

    await act(async () => result.current.handleStatusChange('pack', false))

    expect(result.current.pendingStatuses).toEqual({})
    expect(showErrorToast).toHaveBeenCalledExactlyOnceWith(message)
  })
})
