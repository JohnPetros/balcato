import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ProductFaker } from '@balcato/core/mrp/domain/entities/fakers'

import { useChangeProductUnitAction } from '@/ui/mrp/hooks/use-change-product-unit-action'
import { usePreviewProductUnitChangeQuery } from '@/ui/mrp/hooks/use-preview-product-unit-change-query'
import { showErrorToast } from '@/ui/shared/notifications'

import { useUnitChangeDialog } from '../use-unit-change-dialog'

vi.mock('@/ui/mrp/hooks/use-change-product-unit-action', () => ({
  useChangeProductUnitAction: vi.fn(),
}))
vi.mock('@/ui/mrp/hooks/use-preview-product-unit-change-query', () => ({
  usePreviewProductUnitChangeQuery: vi.fn(),
}))
vi.mock('@/ui/shared/notifications', () => ({ showErrorToast: vi.fn() }))

const useChangeProductUnitActionMock = vi.mocked(useChangeProductUnitAction)
const usePreviewProductUnitChangeQueryMock = vi.mocked(usePreviewProductUnitChangeQuery)
const showErrorToastMock = vi.mocked(showErrorToast)
const product = ProductFaker.fake({ unit: 'g' })
const preview = {
  unitChangePreview: {
    currentUnit: 'g' as const,
    targetUnit: 'kg' as const,
    affected: {
      balances: 2,
      brands: [],
      recipeIngredients: 0,
      recipeYields: 0,
      sizes: 0,
      salePackagings: [
        { salePackagingId: 'packaging-1', name: 'Unidade', quantity: 250 },
        {
          salePackagingId: 'packaging-2',
          name: 'Pack com 6',
          brandName: 'Kibon',
          quantity: 1500,
        },
      ],
      accompanimentLinks: 0,
      hasIdealStock: true,
      hasCurrentUnitCost: true,
    },
  },
  unitChangePreviewError: null,
  hasUnitChangePreviewError: false,
  isLoadingUnitChangePreview: false,
  isPendingUnitChangePreview: false,
  isRefreshingUnitChangePreview: true,
  retryUnitChangePreview: vi.fn(),
}

describe('useUnitChangeDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePreviewProductUnitChangeQueryMock.mockReturnValue(preview as never)
    useChangeProductUnitActionMock.mockReturnValue({
      changeProductUnit: vi.fn().mockResolvedValue(undefined),
      changeProductUnitError: null,
      isChangingProductUnit: false,
    } as never)
  })

  it('changes a unit and closes after success', async () => {
    const changeProductUnit = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()
    useChangeProductUnitActionMock.mockReturnValue({
      changeProductUnit,
      changeProductUnitError: null,
      isChangingProductUnit: false,
    } as never)
    const { result } = renderHook(() =>
      useUnitChangeDialog({
        currentUnit: 'g',
        onOpenChange,
        open: true,
        product,
        targetUnit: 'kg',
      }),
    )

    await act(async () => result.current.handleConfirm())

    expect(changeProductUnit).toHaveBeenCalledWith({
      targetUnit: 'kg',
      expectedUpdatedAt: product.updatedAt,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(result.current.isRefreshingUnitChangePreview).toBe(true)
    // The numbers stay, so only the unit after the arrow changes.
    expect(result.current.impactRows).toEqual([
      { label: 'Saldos', value: 2 },
      {
        label: 'Embalagens de venda',
        value: 2,
        items: [
          { id: 'packaging-1', label: 'Unidade · 250 g', nextQuantity: '250 kg' },
          {
            id: 'packaging-2',
            label: 'Kibon · Pack com 6 · 1500 g',
            nextQuantity: '1500 kg',
          },
        ],
      },
    ])
    expect(result.current.unaffectedLabels).toEqual([
      'Ingredientes em receitas',
      'Rendimentos de receitas',
      'Tamanhos',
      'Acompanhamentos',
    ])
  })

  it('allows cross-dimension changes, blocks pending close, and reports failures', async () => {
    const onOpenChange = vi.fn()
    const changeProductUnit = vi.fn().mockRejectedValue(new Error('Falha'))
    usePreviewProductUnitChangeQueryMock.mockReturnValue({
      ...preview,
    } as never)
    useChangeProductUnitActionMock.mockReturnValue({
      changeProductUnit,
      changeProductUnitError: null,
      isChangingProductUnit: false,
    } as never)
    const { result, rerender } = renderHook(() =>
      useUnitChangeDialog({
        currentUnit: 'g',
        onOpenChange,
        open: true,
        product,
        targetUnit: 'kg',
      }),
    )

    await act(async () => result.current.handleConfirm())
    expect(changeProductUnit).toHaveBeenCalledWith({
      targetUnit: 'kg',
      expectedUpdatedAt: product.updatedAt,
    })

    usePreviewProductUnitChangeQueryMock.mockReturnValue(preview as never)
    useChangeProductUnitActionMock.mockReturnValue({
      changeProductUnit,
      changeProductUnitError: null,
      isChangingProductUnit: true,
    } as never)
    rerender()
    act(() => result.current.handleOpenChange(false))
    expect(onOpenChange).not.toHaveBeenCalled()

    useChangeProductUnitActionMock.mockReturnValue({
      changeProductUnit,
      changeProductUnitError: null,
      isChangingProductUnit: false,
    } as never)
    rerender()
    await act(async () => result.current.handleConfirm())
    expect(showErrorToastMock).toHaveBeenCalledWith(
      'Não foi possível alterar a unidade. Tente novamente.',
    )

    usePreviewProductUnitChangeQueryMock.mockReturnValue({
      ...preview,
      unitChangePreview: undefined,
    } as never)
    rerender()
    expect(result.current.impactRows).toEqual([])
    expect(result.current.unaffectedLabels).toEqual([])
  })
})
