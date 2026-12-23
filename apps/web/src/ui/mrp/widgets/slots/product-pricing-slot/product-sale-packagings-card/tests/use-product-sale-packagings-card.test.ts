import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ProductFaker,
  SalePackagingFaker,
} from '@balcato/core/mrp/domain/entities/fakers'
import type { ProductPricingDetails } from '@balcato/core/mrp/domain/structures'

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
const onAdd = vi.fn()
const onEdit = vi.fn()
const UNIT = SalePackagingFaker.fake({ id: 'unit', name: 'Unidade', quantity: 1 })
const PACK = SalePackagingFaker.fake({ id: 'pack', name: 'Pack com 6', quantity: 6 })

function createDetails(
  overrides: Partial<ProductPricingDetails> = {},
): ProductPricingDetails {
  return {
    mode: 'resale-single',
    product: ProductFaker.fake({ categories: ['resale'], unit: 'un' }),
    salePackagingLists: [{ isPrimaryBrand: false, salePackagings: [UNIT, PACK] }],
    sizes: [],
    accompanimentPrice: null,
    suggestedAccompanimentPrice: null,
    ...overrides,
  }
}

function renderCardHook(details = createDetails(), canManage = true) {
  return renderHook(() =>
    useProductSalePackagingsCard({
      canManage,
      details,
      onAdd,
      onEdit,
      productId: 'product-1',
    }),
  )
}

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
    const { result } = renderCardHook()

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
    const { result } = renderCardHook()

    await act(async () => result.current.handleStatusChange('pack', false))

    expect(result.current.pendingStatuses).toEqual({})
    expect(showErrorToast).toHaveBeenCalledExactlyOnceWith(message)
  })

  it('offers the table actions for a Single-stock list with packagings', () => {
    const { result } = renderCardHook()
    const target = document.createElement('button')

    result.current.handleHeaderAdd?.(target)
    result.current.handleAddPackaging(target)
    result.current.handleEditSingle(PACK, target)

    expect(result.current).toMatchObject({
      isByBrand: false,
      isSinglePrice: false,
      singleList: [UNIT, PACK],
    })
    expect(onAdd).toHaveBeenCalledTimes(2)
    expect(onAdd).toHaveBeenCalledWith(undefined, target)
    expect(onEdit).toHaveBeenCalledExactlyOnceWith(PACK, undefined, target)
  })

  it.each([
    ['no packaging', []],
    ['a lone Unidade', [UNIT]],
  ])('shows a single price for %s without a header action', (_name, salePackagings) => {
    const { result } = renderCardHook(
      createDetails({
        salePackagingLists: [{ isPrimaryBrand: false, salePackagings }],
      }),
    )

    expect(result.current.isSinglePrice).toBe(true)
    expect(result.current.handleHeaderAdd).toBeUndefined()
  })

  it('leaves the lists of a By-brand product to their brands', () => {
    const { result } = renderCardHook(createDetails({ mode: 'resale-by-brand' }))

    expect(result.current.isByBrand).toBe(true)
    expect(result.current.singleList).toEqual([])
  })

  it('gives an Operator the tables without add actions', () => {
    const { result } = renderCardHook(
      createDetails({
        salePackagingLists: [{ isPrimaryBrand: false, salePackagings: [UNIT] }],
      }),
      false,
    )

    expect(result.current.isSinglePrice).toBe(false)
    expect(result.current.handleAddSingle).toBeUndefined()
    expect(result.current.handleHeaderAdd).toBeUndefined()
  })
})
