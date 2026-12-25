import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useRemoveSalePackagingAction } from '@/ui/mrp/hooks/use-remove-sale-packaging-action'
import { useSalePackagingRemovalImpactQuery } from '@/ui/mrp/hooks/use-sale-packaging-removal-impact-query'

import { useRemoveSalePackagingDialog } from '../use-remove-sale-packaging-dialog'

vi.mock('@/ui/mrp/hooks/use-remove-sale-packaging-action', () => ({
  useRemoveSalePackagingAction: vi.fn(),
}))
vi.mock('@/ui/mrp/hooks/use-sale-packaging-removal-impact-query', () => ({
  useSalePackagingRemovalImpactQuery: vi.fn(),
}))

const useRemoveSalePackagingActionMock = vi.mocked(useRemoveSalePackagingAction)
const useImpactQueryMock = vi.mocked(useSalePackagingRemovalImpactQuery)
const removeSalePackaging = vi.fn()
const retryRemovalImpact = vi.fn()
const onOpenChange = vi.fn()
const onSuccess = vi.fn()
const COMBOS = [{ discountId: 'discount-1', name: 'Combo', status: 'active' as const }]

function mockImpact(
  overrides: Partial<ReturnType<typeof useSalePackagingRemovalImpactQuery>> = {},
) {
  useImpactQueryMock.mockReturnValue({
    removalImpact: { salePackagingName: 'Pack com 6', combos: COMBOS },
    removalImpactError: null,
    isLoadingRemovalImpact: false,
    retryRemovalImpact,
    ...overrides,
  } as ReturnType<typeof useSalePackagingRemovalImpactQuery>)
}

function renderDialog() {
  return renderHook(() =>
    useRemoveSalePackagingDialog({
      onOpenChange,
      onSuccess,
      productId: 'product-1',
      salePackagingId: 'pack',
    }),
  ).result
}

describe('useRemoveSalePackagingDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    removeSalePackaging.mockResolvedValue(undefined)
    useRemoveSalePackagingActionMock.mockReturnValue({
      error: null,
      isPending: false,
      removeSalePackaging,
    })
    mockImpact()
  })

  afterEach(cleanup)

  it('exposes the Combos of the chosen packaging', () => {
    const result = renderDialog()

    expect(useImpactQueryMock).toHaveBeenCalledWith('product-1', 'pack')
    expect(useRemoveSalePackagingActionMock).toHaveBeenCalledWith('product-1')
    expect(result.current.combos).toEqual(COMBOS)
    expect(result.current.hasImpactError).toBe(false)
  })

  it('withholds the Combos while loading and after a failure, and retries', () => {
    mockImpact({ isLoadingRemovalImpact: true })
    expect(renderDialog().current.combos).toBeUndefined()

    mockImpact({ removalImpact: undefined, removalImpactError: new Error('x') })
    const result = renderDialog()
    expect(result.current.combos).toBeUndefined()
    expect(result.current.hasImpactError).toBe(true)
    act(() => result.current.handleRetry())
    expect(retryRemovalImpact).toHaveBeenCalledOnce()
  })

  it('removes the packaging and completes the success flow', async () => {
    const result = renderDialog()

    await act(async () => result.current.handleConfirm())

    expect(removeSalePackaging).toHaveBeenCalledExactlyOnceWith('pack')
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSuccess).toHaveBeenCalledOnce()
  })

  it.each([
    ['the server message', new Error('request failed'), 'request failed'],
    [
      'a fallback message',
      'unknown',
      'Não foi possível remover a embalagem. Tente novamente.',
    ],
  ])('stays open with %s when the removal fails', async (_name, failure, message) => {
    removeSalePackaging.mockRejectedValue(failure)
    const result = renderDialog()

    await act(async () => result.current.handleConfirm())

    expect(result.current.formError).toBe(message)
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })
})
