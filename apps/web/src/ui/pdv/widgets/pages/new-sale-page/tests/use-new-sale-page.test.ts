import { OrderPaymentMethod } from '@balcato/core/pdv/domain/structures'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useActiveSalesChannelsQuery } from '@/ui/pdv/hooks/use-active-sales-channels-query'
import { usePreviewOrderAction } from '@/ui/pdv/hooks/use-preview-order-action'
import { useRegisterOrderAction } from '@/ui/pdv/hooks/use-register-order-action'
import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'
import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'

import { getNewSaleCartStorageKey } from '../new-sale-cart-storage'
import { useNewSalePage } from '../use-new-sale-page'

vi.mock('@/ui/pdv/hooks/use-active-sales-channels-query', () => ({
  useActiveSalesChannelsQuery: vi.fn(),
}))
vi.mock('@/ui/pdv/hooks/use-preview-order-action', () => ({
  usePreviewOrderAction: vi.fn(),
}))
vi.mock('@/ui/pdv/hooks/use-register-order-action', () => ({
  useRegisterOrderAction: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-auth-context', () => ({ useAuthContext: vi.fn() }))
vi.mock('@/ui/shared/hooks/use-analytics-context', () => ({
  useAnalyticsContext: vi.fn(),
}))

const useActiveSalesChannelsQueryMock = vi.mocked(useActiveSalesChannelsQuery)
const usePreviewOrderActionMock = vi.mocked(usePreviewOrderAction)
const useRegisterOrderActionMock = vi.mocked(useRegisterOrderAction)
const useAuthContextMock = vi.mocked(useAuthContext)
const useAnalyticsContextMock = vi.mocked(useAnalyticsContext)

const SALE_IDS = [
  '5b0e8c1a-7a52-4c8e-9a55-0c8f1f5d2a11',
  '5b0e8c1a-7a52-4c8e-9a55-0c8f1f5d2a12',
] as const

function mockAnalytics() {
  let salesCount = 0
  let attemptsCount = 0
  const analytics = {
    completeWorkflow: vi.fn(),
    endWorkflow: vi.fn(),
    recordBlock: vi.fn(),
    recordFailure: vi.fn(),
    startAttempt: vi.fn(() => {
      attemptsCount += 1
      return { attempt: attemptsCount }
    }),
    startWorkflow: vi.fn((input: { restoredOccurrenceId?: string }) => {
      if (input.restoredOccurrenceId) return { occurrenceId: input.restoredOccurrenceId }
      salesCount += 1
      return { occurrenceId: SALE_IDS[salesCount - 1] }
    }),
  }
  useAnalyticsContextMock.mockReturnValue(analytics as never)
  return analytics
}

const account = { establishmentId: 'establishment-1' }

const product = {
  productId: 'product-1',
  name: 'Pote pronto',
  kind: 'resale' as const,
  stockControl: 'single' as const,
  isActive: true,
  isAvailable: true,
  sizes: [],
  salePackagings: [
    {
      salePackagingId: 'packaging-unit',
      name: 'Unidade',
      quantity: 1,
      basePrice: 10,
      isActive: true,
      isAvailable: true,
    },
  ],
  resaleBrands: [],
}

describe('useNewSalePage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    useAuthContextMock.mockReturnValue({ account } as never)
    mockAnalytics()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    vi.clearAllMocks()
  })

  it('owns local cart quantity changes and sends a preview input without prices', async () => {
    const previewOrder = vi.fn().mockResolvedValue({
      response: {
        body: {
          cart: {
            establishmentId: 'establishment-1',
            lines: [],
            discounts: [],
            subtotal: 0,
            totalDiscount: 0,
            total: 0,
          },
          previewToken: 'preview-token',
        },
        isFailure: false,
        statusCode: 200,
      },
    })
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder,
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder: vi.fn(),
    } as never)

    const { result } = renderHook(() => useNewSalePage())
    const line = {
      accompanimentIds: [],
      kind: 'resale' as const,
      productId: product.productId,
      quantity: 1,
      salePackagingId: 'packaging-unit',
    }

    act(() => result.current.handleSelectProduct(product))
    act(() => result.current.handleSaveLine(line))
    act(() => result.current.handleQuantityChange(0, 2))

    await waitFor(() => expect(result.current.lineInputs[0]?.quantity).toBe(2))
    await waitFor(() => expect(previewOrder).toHaveBeenCalled())
    const request = previewOrder.mock.calls.at(-1)?.[0]
    expect(request).toEqual({
      lines: [
        {
          kind: 'resale',
          productId: product.productId,
          quantity: 2,
          salePackagingId: 'packaging-unit',
        },
      ],
    })
    expect(request).not.toHaveProperty('total')
    expect(request).not.toHaveProperty('price')
  })

  it('restores the cart from localStorage and requests a fresh preview', async () => {
    const line = {
      accompanimentIds: [],
      kind: 'resale' as const,
      productId: product.productId,
      quantity: 2,
      salePackagingId: 'packaging-unit',
    }
    const previewOrder = vi.fn().mockResolvedValue({
      response: {
        body: {
          cart: {
            establishmentId: 'establishment-1',
            lines: [],
            discounts: [],
            subtotal: 0,
            totalDiscount: 0,
            total: 0,
          },
          previewToken: 'preview-token',
        },
        isFailure: false,
        statusCode: 200,
      },
    })
    window.localStorage.setItem(
      getNewSaleCartStorageKey(account.establishmentId),
      JSON.stringify({ version: 3, lineInputs: [line], products: [product] }),
    )
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder,
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder: vi.fn(),
    } as never)

    const { result } = renderHook(() => useNewSalePage())

    await waitFor(() => expect(result.current.lineInputs).toEqual([line]))
    expect(result.current.catalogProducts).toEqual([product])
    await waitFor(() =>
      expect(previewOrder).toHaveBeenCalledWith({
        lines: [
          {
            kind: 'resale',
            productId: product.productId,
            quantity: 2,
            salePackagingId: 'packaging-unit',
          },
        ],
      }),
    )
  })

  it('keeps repeated portion products as separate lines by accompaniment configuration', async () => {
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder: vi.fn().mockResolvedValue({
        response: { body: {}, isFailure: false, statusCode: 200 },
      }),
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder: vi.fn(),
    } as never)

    const { result } = renderHook(() => useNewSalePage())
    const firstLine = {
      accompanimentIds: ['granola'],
      kind: 'portion' as const,
      productId: 'acai',
      quantity: 1,
      sizeId: 'large',
    }
    const secondLine = {
      ...firstLine,
      accompanimentIds: ['banana'],
    }

    act(() => result.current.handleSaveLine(firstLine))
    act(() => result.current.handleSaveLine(secondLine))

    expect(result.current.lineInputs).toEqual([firstLine, secondLine])
    act(() => result.current.handleQuantityChange(1, 3))
    expect(result.current.lineInputs).toEqual([firstLine, { ...secondLine, quantity: 3 }])
  })

  it('removes the persisted cart when the current order is cleared', async () => {
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder: vi.fn().mockResolvedValue({
        response: {
          body: {
            cart: {
              establishmentId: 'establishment-1',
              lines: [],
              discounts: [],
              subtotal: 0,
              totalDiscount: 0,
              total: 0,
            },
            previewToken: 'preview-token',
          },
          isFailure: false,
          statusCode: 200,
        },
      }),
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder: vi.fn(),
    } as never)

    const { result } = renderHook(() => useNewSalePage())
    act(() =>
      result.current.handleSaveLine({
        accompanimentIds: [],
        kind: 'resale',
        productId: product.productId,
        quantity: 1,
        salePackagingId: 'packaging-unit',
      }),
    )

    await waitFor(() =>
      expect(
        window.localStorage.getItem(getNewSaleCartStorageKey(account.establishmentId)),
      ).not.toBeNull(),
    )
    act(() => result.current.handleClear())

    await waitFor(() =>
      expect(
        window.localStorage.getItem(getNewSaleCartStorageKey(account.establishmentId)),
      ).toBeNull(),
    )
  })

  it('creates a new idempotency key for every cart or channel mutation', () => {
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder: vi.fn(),
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder: vi.fn(),
    } as never)

    const { result } = renderHook(() => useNewSalePage())
    const line = {
      accompanimentIds: [],
      kind: 'resale' as const,
      productId: product.productId,
      quantity: 1,
      salePackagingId: 'packaging-unit',
    }

    act(() => result.current.handleSaveLine(line))
    const afterAdd = result.current.idempotencyKey
    act(() => result.current.handleQuantityChange(0, 2))
    const afterQuantity = result.current.idempotencyKey
    act(() => result.current.handleChannelChange('channel-1'))
    const afterChannel = result.current.idempotencyKey

    expect(afterAdd).toBeTruthy()
    expect(afterQuantity).toBeTruthy()
    expect(afterChannel).toBeTruthy()
    expect(afterQuantity).not.toBe(afterAdd)
    expect(afterChannel).not.toBe(afterQuantity)
  })

  it('reuses the unchanged registration request key only for a retry', async () => {
    const previewOrder = vi.fn().mockResolvedValue({
      response: {
        body: {
          cart: {
            establishmentId: 'establishment-1',
            lines: [],
            discounts: [],
            subtotal: 0,
            totalDiscount: 0,
            total: 0,
          },
          previewToken: 'preview-token',
        },
        isFailure: false,
        statusCode: 200,
      },
    })
    const registerOrder = vi
      .fn()
      .mockResolvedValueOnce({ response: { isFailure: true, statusCode: 503 } })
      .mockResolvedValueOnce({
        response: {
          body: { kind: 'registered', order: {}, replayed: false },
          isFailure: false,
          statusCode: 201,
        },
      })
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder,
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder,
    } as never)

    const { result } = renderHook(() => useNewSalePage())
    act(() =>
      result.current.handleSaveLine({
        accompanimentIds: [],
        kind: 'resale',
        productId: product.productId,
        quantity: 1,
        salePackagingId: 'packaging-unit',
      }),
    )
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Pix))
    act(() => result.current.handleRegister())
    await act(async () => {
      await result.current.handleConfirmRegistration()
    })

    expect(result.current.registrationFeedback).toBe('rollback')
    const firstRequest = registerOrder.mock.calls[0]?.[0]

    act(() => result.current.handleRetryRegistration())
    await waitFor(() => expect(result.current.registeredOrder).toBeDefined())

    expect(registerOrder).toHaveBeenCalledTimes(2)
    expect(registerOrder.mock.calls[1]?.[0]).toEqual(firstRequest)
  })

  it('surfaces preview failures and refreshes the request when the user retries', async () => {
    const previewOrder = vi
      .fn()
      .mockResolvedValueOnce({
        response: { isFailure: true, errorMessage: 'Preço indisponível' },
      })
      .mockResolvedValueOnce({
        response: {
          body: {
            cart: {
              establishmentId: 'establishment-1',
              lines: [],
              discounts: [],
              subtotal: 10,
              totalDiscount: 0,
              total: 10,
            },
            previewToken: 'refreshed-preview',
          },
          isFailure: false,
          statusCode: 200,
        },
      })
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder,
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder: vi.fn(),
    } as never)

    const { result } = renderHook(() => useNewSalePage())
    act(() =>
      result.current.handleSaveLine({
        accompanimentIds: [],
        kind: 'resale',
        productId: product.productId,
        quantity: 1,
        salePackagingId: 'packaging-unit',
      }),
    )
    await waitFor(() => expect(result.current.previewError).toBe('Preço indisponível'))

    act(() => result.current.handleRefreshPreview())
    await waitFor(() => expect(result.current.previewToken).toBe('refreshed-preview'))
    expect(previewOrder).toHaveBeenCalledTimes(2)
    expect(result.current.previewError).toBeUndefined()
  })

  it('keeps the cart safe when quantities are outside the supported bounds', async () => {
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder: vi.fn(),
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder: vi.fn(),
    } as never)
    const { result } = renderHook(() => useNewSalePage())
    const line = {
      accompanimentIds: [],
      kind: 'resale' as const,
      productId: product.productId,
      quantity: 1,
      salePackagingId: 'packaging-unit',
    }

    act(() => result.current.handleSaveLine(line))
    act(() => result.current.handleQuantityChange(0, 0))
    act(() => result.current.handleQuantityChange(0, 1000))
    expect(result.current.lineInputs).toEqual([line])

    act(() => result.current.handleEditLine(line, undefined, 0))
    expect(result.current.selectedProduct).toBeUndefined()
    act(() => result.current.handleDialogOpenChange(false))
    expect(result.current.editingLine).toBeUndefined()
  })

  it('maps a transient registration response to a verification retry and then a registered order', async () => {
    const previewOrder = vi.fn().mockResolvedValue({
      response: {
        body: {
          cart: {
            establishmentId: 'establishment-1',
            lines: [],
            discounts: [],
            subtotal: 10,
            totalDiscount: 0,
            total: 10,
          },
          previewToken: 'preview-token',
        },
        isFailure: false,
        statusCode: 200,
      },
    })
    const registerOrder = vi
      .fn()
      .mockResolvedValueOnce({ response: { statusCode: 0, isFailure: true } })
      .mockResolvedValueOnce({
        response: {
          body: { kind: 'registered', order: { id: 'order-1' }, replayed: false },
          isFailure: false,
          statusCode: 201,
        },
      })
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder,
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder,
    } as never)

    const { result } = renderHook(() => useNewSalePage())
    act(() =>
      result.current.handleSaveLine({
        accompanimentIds: [],
        kind: 'resale',
        productId: product.productId,
        quantity: 1,
        salePackagingId: 'packaging-unit',
      }),
    )
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Pix))
    act(() => result.current.handleRegister())
    await act(async () => result.current.handleConfirmRegistration())

    await waitFor(() => expect(result.current.registeredOrder).toEqual({ id: 'order-1' }))
    expect(registerOrder).toHaveBeenCalledTimes(2)
    expect(result.current.isVerification).toBe(false)
    expect(result.current.lineInputs).toEqual([])
  })

  it('preserves a repriced preview, then refreshes same-line facts after channel change', async () => {
    const previewOrder = vi
      .fn()
      .mockResolvedValueOnce({
        response: {
          body: {
            cart: {
              establishmentId: 'establishment-1',
              lines: [],
              discounts: [],
              subtotal: 10,
              totalDiscount: 0,
              total: 10,
            },
            previewToken: 'preview-token',
          },
          isFailure: false,
          statusCode: 200,
        },
      })
      .mockResolvedValueOnce({
        response: {
          body: {
            cart: {
              establishmentId: 'establishment-1',
              lines: [],
              discounts: [],
              subtotal: 10,
              totalDiscount: 0,
              total: 10,
            },
            previewToken: 'channel-preview',
          },
          isFailure: false,
          statusCode: 200,
        },
      })
    const recalculatedCart = {
      establishmentId: 'establishment-1',
      lines: [
        {
          accompanimentIds: [],
          kind: 'resale' as const,
          productId: product.productId,
          quantity: 2,
          salePackagingId: 'packaging-unit',
        },
      ],
      discounts: [],
      subtotal: 20,
      totalDiscount: 0,
      total: 20,
    }
    const registerOrder = vi
      .fn()
      .mockResolvedValueOnce({
        response: {
          body: {
            kind: 'repriced',
            recalculatedCart,
            previewToken: 'new-preview',
            changes: [],
          },
          isFailure: true,
          statusCode: 409,
        },
      })
      .mockResolvedValueOnce({
        response: {
          body: { kind: 'review-required', shortages: [], changes: [] },
          isFailure: false,
          statusCode: 201,
        },
      })
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    usePreviewOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      previewOrder,
    } as never)
    useRegisterOrderActionMock.mockReturnValue({
      error: null,
      isPending: false,
      registerOrder,
    } as never)

    const { result } = renderHook(() => useNewSalePage())
    act(() =>
      result.current.handleSaveLine({
        accompanimentIds: [],
        kind: 'resale',
        productId: product.productId,
        quantity: 1,
        salePackagingId: 'packaging-unit',
      }),
    )
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Pix))
    act(() => result.current.handleRegister())
    await act(async () => result.current.handleConfirmRegistration())

    expect(result.current.registrationResult?.kind).toBe('repriced')
    expect(result.current.lineInputs[0]?.quantity).toBe(2)
    expect(result.current.previewToken).toBe('new-preview')
    act(() => result.current.handleFeedbackAction())
    expect(result.current.isRegistrationOpen).toBe(true)
    act(() => result.current.handleChannelChange('channel-1'))
    await waitFor(() => expect(result.current.previewToken).toBe('channel-preview'))
    expect(previewOrder).toHaveBeenCalledTimes(2)
    expect(previewOrder.mock.calls[1]?.[0]).toMatchObject({
      channelId: 'channel-1',
      lines: [{ quantity: 2, productId: product.productId }],
    })
    await act(async () => result.current.handleConfirmRegistration())
    expect(result.current.registrationResult?.kind).toBe('review-required')
    expect(registerOrder.mock.calls[1]?.[0]).toMatchObject({
      channelId: 'channel-1',
      previewToken: 'channel-preview',
    })
  })
})

const previewCart = {
  establishmentId: 'establishment-1',
  lines: [],
  discounts: [],
  subtotal: 10,
  totalDiscount: 0,
  total: 10,
}
const resaleLine = {
  accompanimentIds: [],
  kind: 'resale' as const,
  productId: product.productId,
  quantity: 1,
  salePackagingId: 'packaging-unit',
}
const registeredResponse = {
  response: {
    body: { kind: 'registered', order: { id: 'order-1' }, replayed: false },
    isFailure: false,
    statusCode: 201,
  },
}

function setupPaymentMethodHook(
  registerOrder = vi.fn().mockResolvedValue(registeredResponse),
) {
  const previewOrder = vi.fn().mockResolvedValue({
    response: {
      body: { cart: previewCart, previewToken: 'preview-token' },
      isFailure: false,
      statusCode: 200,
    },
  })
  useActiveSalesChannelsQueryMock.mockReturnValue({
    activeSalesChannels: [],
    isActiveSalesChannelsError: false,
    isLoadingActiveSalesChannels: false,
    isRefreshingActiveSalesChannels: false,
  } as never)
  usePreviewOrderActionMock.mockReturnValue({
    error: null,
    isPending: false,
    previewOrder,
  } as never)
  useRegisterOrderActionMock.mockReturnValue({
    error: null,
    isPending: false,
    registerOrder,
  } as never)
  return { previewOrder, registerOrder, ...renderHook(() => useNewSalePage()) }
}

function readStoredCart() {
  const raw = window.localStorage.getItem(
    getNewSaleCartStorageKey(account.establishmentId),
  )
  return raw ? JSON.parse(raw) : null
}

describe('useNewSalePage payment method', () => {
  beforeEach(() => {
    window.localStorage.clear()
    useAuthContextMock.mockReturnValue({ account } as never)
    mockAnalytics()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    vi.clearAllMocks()
  })

  it('starts without a method and never lets a method change reach the preview', async () => {
    const { previewOrder, result } = setupPaymentMethodHook()
    expect(result.current.paymentMethod).toBeUndefined()
    act(() => result.current.handleSaveLine(resaleLine))
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    expect(previewOrder).toHaveBeenCalledTimes(1)
    const keyBeforeChange = result.current.idempotencyKey

    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Pix))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.CreditCard))

    expect(result.current.paymentMethod).toBe(OrderPaymentMethod.CreditCard)
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(previewOrder).toHaveBeenCalledTimes(1)
    expect(result.current.previewToken).toBe('preview-token')
    expect(result.current.previewCart).toEqual(previewCart)
    expect(result.current.idempotencyKey).not.toBe(keyBeforeChange)
    for (const [request] of previewOrder.mock.calls) {
      expect(request).not.toHaveProperty('paymentMethod')
    }
  })

  it('does not open registration or send a request while no method is chosen', async () => {
    const { registerOrder, result } = setupPaymentMethodHook()
    act(() => result.current.handleSaveLine(resaleLine))
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))

    act(() => result.current.handleRegister())
    await act(async () => result.current.handleConfirmRegistration())

    expect(result.current.isRegistrationOpen).toBe(false)
    expect(registerOrder).not.toHaveBeenCalled()
  })

  it('posts the selected method and rotates the key when the method changes after a failure', async () => {
    const registerOrder = vi
      .fn()
      .mockResolvedValueOnce({ response: { isFailure: true, statusCode: 503 } })
      .mockResolvedValueOnce({ response: { isFailure: true, statusCode: 503 } })
      .mockResolvedValueOnce(registeredResponse)
    const { result } = setupPaymentMethodHook(registerOrder)
    act(() => result.current.handleSaveLine(resaleLine))
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Pix))
    act(() => result.current.handleRegister())
    await act(async () => result.current.handleConfirmRegistration())

    expect(registerOrder.mock.calls[0]?.[0]).toMatchObject({
      paymentMethod: OrderPaymentMethod.Pix,
      previewToken: 'preview-token',
    })
    expect(result.current.registrationFeedback).toBe('rollback')

    act(() => result.current.handleFeedbackAction())
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Cash))
    act(() => result.current.handleRegister())
    await act(async () => result.current.handleConfirmRegistration())

    const firstRequest = registerOrder.mock.calls[0]?.[0]
    const secondRequest = registerOrder.mock.calls[1]?.[0]
    expect(secondRequest.paymentMethod).toBe(OrderPaymentMethod.Cash)
    expect(secondRequest.idempotencyKey).not.toBe(firstRequest.idempotencyKey)

    act(() => result.current.handleRetryRegistration())
    await waitFor(() => expect(result.current.registeredOrder).toBeDefined())
    expect(registerOrder.mock.calls[2]?.[0]).toEqual(secondRequest)
  })

  it('keeps the method through item edits, removals, quantity and channel changes and recalculation', async () => {
    const { result } = setupPaymentMethodHook()
    act(() => result.current.handleSelectProduct(product))
    act(() => result.current.handleSaveLine(resaleLine))
    act(() => result.current.handleSaveLine({ ...resaleLine, quantity: 3 }))
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.DebitCard))

    act(() => result.current.handleQuantityChange(0, 2))
    expect(result.current.paymentMethod).toBe(OrderPaymentMethod.DebitCard)
    act(() => result.current.handleEditLine(resaleLine, product, 1))
    act(() => result.current.handleSaveLine({ ...resaleLine, quantity: 4 }))
    expect(result.current.paymentMethod).toBe(OrderPaymentMethod.DebitCard)
    act(() => result.current.handleChannelChange('channel-1'))
    expect(result.current.paymentMethod).toBe(OrderPaymentMethod.DebitCard)
    act(() => result.current.handleRefreshPreview())
    expect(result.current.paymentMethod).toBe(OrderPaymentMethod.DebitCard)
    act(() => result.current.handleRemoveLine(0))
    expect(result.current.paymentMethod).toBe(OrderPaymentMethod.DebitCard)
    expect(result.current.lineInputs).toHaveLength(1)
  })

  it.each([
    ['rollback after a 5xx', { isFailure: true, statusCode: 503 }],
    ['an invalid preview token', { isFailure: true, statusCode: 400 }],
    ['an unprocessable body', { isFailure: true, statusCode: 422 }],
    [
      'a repriced result',
      {
        body: {
          kind: 'repriced',
          recalculatedCart: {
            ...previewCart,
            lines: [
              { ...resaleLine, baseUnitPrice: 12, finalUnitPrice: 12, subtotal: 12 },
            ],
          },
          previewToken: 'new-preview',
          changes: [],
        },
        isFailure: true,
        statusCode: 409,
      },
    ],
    [
      'a review-required result',
      {
        body: { kind: 'review-required', shortages: [], changes: [] },
        isFailure: true,
        statusCode: 409,
      },
    ],
    [
      'a correction-required result',
      {
        body: {
          kind: 'correction-required',
          invalidConfigurations: [],
          shortages: [],
          changes: [],
        },
        isFailure: true,
        statusCode: 409,
      },
    ],
    ['a lost connection', { isFailure: true, statusCode: 0 }],
  ] as const)('keeps the selected method after %s', async (_name, response) => {
    const registerOrder = vi.fn().mockResolvedValue({ response })
    const { result } = setupPaymentMethodHook(registerOrder)
    act(() => result.current.handleSaveLine(resaleLine))
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.CreditCard))
    act(() => result.current.handleRegister())

    await act(async () => result.current.handleConfirmRegistration())

    expect(registerOrder).toHaveBeenCalled()
    expect(result.current.registeredOrder).toBeUndefined()
    expect(result.current.paymentMethod).toBe(OrderPaymentMethod.CreditCard)
    expect(result.current.lineInputs.length).toBeGreaterThan(0)
  })

  it('keeps the method after a registration that rejects with an exception', async () => {
    const registerOrder = vi.fn().mockRejectedValue(new Error('Falha de rede'))
    const { result } = setupPaymentMethodHook(registerOrder)
    act(() => result.current.handleSaveLine(resaleLine))
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Cash))
    act(() => result.current.handleRegister())

    await act(async () => result.current.handleConfirmRegistration())

    expect(result.current.registrationError).toBe('Falha de rede')
    expect(result.current.paymentMethod).toBe(OrderPaymentMethod.Cash)
  })

  it('saves the method in the version 3 cart and restores it after a reload', async () => {
    const first = setupPaymentMethodHook()
    act(() => first.result.current.handleSelectProduct(product))
    act(() => first.result.current.handleSaveLine(resaleLine))
    act(() => first.result.current.handleChannelChange('channel-1'))
    act(() => first.result.current.handlePaymentMethodChange(OrderPaymentMethod.Pix))
    await waitFor(() => expect(readStoredCart()?.paymentMethod).toBe('pix'))
    expect(readStoredCart()).toMatchObject({ version: 3, channelId: 'channel-1' })
    first.unmount()

    const reloaded = setupPaymentMethodHook()

    await waitFor(() => expect(reloaded.result.current.lineInputs).toEqual([resaleLine]))
    expect(reloaded.result.current.paymentMethod).toBe(OrderPaymentMethod.Pix)
    expect(reloaded.result.current.channelId).toBe('channel-1')
  })

  it.each([1, 2])(
    'discards a version %i cart saved before sale packagings',
    async (version) => {
      window.localStorage.setItem(
        getNewSaleCartStorageKey(account.establishmentId),
        JSON.stringify({
          version,
          lineInputs: [resaleLine],
          products: [product],
          channelId: 'channel-1',
        }),
      )

      const { result } = setupPaymentMethodHook()

      await waitFor(() => expect(readStoredCart()).toBeNull())
      expect(result.current.lineInputs).toEqual([])
      expect(result.current.channelId).toBeUndefined()
      expect(result.current.paymentMethod).toBeUndefined()
      expect(result.current.previewCart).toBeUndefined()
    },
  )

  it('discards a stored cart whose method is not one of the four values', async () => {
    window.localStorage.setItem(
      getNewSaleCartStorageKey(account.establishmentId),
      JSON.stringify({
        version: 3,
        lineInputs: [resaleLine],
        products: [product],
        paymentMethod: 'voucher',
      }),
    )

    const { result } = setupPaymentMethodHook()

    await waitFor(() =>
      expect(
        window.localStorage.getItem(getNewSaleCartStorageKey(account.establishmentId)),
      ).toBeNull(),
    )
    expect(result.current.lineInputs).toEqual([])
    expect(result.current.paymentMethod).toBeUndefined()
  })

  it('clears items, channel and method after a successful registration', async () => {
    const { result } = setupPaymentMethodHook()
    act(() => result.current.handleSelectProduct(product))
    act(() => result.current.handleSaveLine(resaleLine))
    act(() => result.current.handleChannelChange('channel-1'))
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Pix))
    act(() => result.current.handleRegister())

    await act(async () => result.current.handleConfirmRegistration())

    expect(result.current.registeredOrder).toEqual({ id: 'order-1' })
    expect(result.current.lineInputs).toEqual([])
    expect(result.current.channelId).toBeUndefined()
    expect(result.current.paymentMethod).toBeUndefined()
    expect(readStoredCart()).toBeNull()

    act(() => result.current.handleNewSale())

    expect(result.current.registeredOrder).toBeUndefined()
    expect(result.current.channelId).toBeUndefined()
    expect(result.current.paymentMethod).toBeUndefined()
  })

  it('clears the items and the method but keeps the channel on Limpar pedido', async () => {
    const { result } = setupPaymentMethodHook()
    act(() => result.current.handleSelectProduct(product))
    act(() => result.current.handleSaveLine(resaleLine))
    act(() => result.current.handleChannelChange('channel-1'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.DebitCard))
    await waitFor(() => expect(readStoredCart()?.paymentMethod).toBe('debit-card'))

    act(() => result.current.handleClear())

    expect(result.current.lineInputs).toEqual([])
    expect(result.current.paymentMethod).toBeUndefined()
    expect(result.current.channelId).toBe('channel-1')
    expect(readStoredCart()).toBeNull()
  })

  it('resolves the registration channel only from the active channels', async () => {
    const { result, rerender } = setupPaymentMethodHook()
    expect(result.current.registrationSummary.isChannelUnresolved).toBe(false)

    act(() => result.current.handleChannelChange('channel-1'))
    expect(result.current.registrationSummary.channel).toBeUndefined()
    expect(result.current.registrationSummary.isChannelUnresolved).toBe(true)

    const channel = { id: 'channel-1', name: 'Balcão', percentage: 0 }
    useActiveSalesChannelsQueryMock.mockReturnValue({
      activeSalesChannels: [channel],
      isActiveSalesChannelsError: false,
      isLoadingActiveSalesChannels: false,
      isRefreshingActiveSalesChannels: false,
    } as never)
    rerender()

    expect(result.current.registrationSummary.channel).toEqual(channel)
    expect(result.current.registrationSummary.isChannelUnresolved).toBe(false)
  })
})

describe('useNewSalePage usage analytics', () => {
  let analytics: ReturnType<typeof mockAnalytics>

  beforeEach(() => {
    window.localStorage.clear()
    useAuthContextMock.mockReturnValue({ account } as never)
    analytics = mockAnalytics()
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    vi.clearAllMocks()
  })

  const completeOrder = {
    response: {
      body: {
        kind: 'registered',
        order: { id: 'order-1', discounts: [], lines: [{ quantity: 4 }] },
        replayed: true,
      },
      isFailure: false,
      statusCode: 201,
    },
  }
  const lostConnection = { response: { isFailure: true, statusCode: 0 } }

  type Page = ReturnType<typeof setupPaymentMethodHook>

  async function confirmOrder({ result }: Page) {
    await waitFor(() => expect(result.current.previewToken).toBe('preview-token'))
    act(() => result.current.handlePaymentMethodChange(OrderPaymentMethod.Pix))
    act(() => result.current.handleRegister())
    await act(async () => result.current.handleConfirmRegistration())
  }

  function saveCart(cart: Record<string, unknown> = {}) {
    window.localStorage.setItem(
      getNewSaleCartStorageKey(account.establishmentId),
      JSON.stringify({
        version: 3,
        lineInputs: [resaleLine],
        products: [product],
        ...cart,
      }),
    )
  }

  it('starts one sale with the first line and saves its ID with the cart', async () => {
    const { result } = setupPaymentMethodHook()
    act(() => result.current.handleSelectProduct(product))
    act(() => result.current.handleDialogOpenChange(false))
    expect(analytics.startWorkflow).not.toHaveBeenCalled()

    act(() => result.current.handleSaveLine(resaleLine))
    act(() => result.current.handleSaveLine(resaleLine))
    act(() => result.current.handleQuantityChange(0, 3))
    act(() => result.current.handleChannelChange('channel-1'))

    expect(analytics.startWorkflow).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(readStoredCart()?.saleId).toBe(SALE_IDS[0]))
  })

  it.each([
    ['clearing the order', (page: Page) => page.result.current.handleClear()],
    ['removing the last line', (page: Page) => page.result.current.handleRemoveLine(0)],
  ])('ends the sale after %s and gives the next one a new ID', async (_name, empty) => {
    const page = setupPaymentMethodHook()
    act(() => page.result.current.handleSaveLine(resaleLine))

    act(() => empty(page))
    expect(analytics.endWorkflow).toHaveBeenCalledTimes(1)
    act(() => page.result.current.handleSaveLine(resaleLine))

    expect(analytics.startWorkflow).toHaveBeenCalledTimes(2)
    expect(analytics.completeWorkflow).not.toHaveBeenCalled()
    await waitFor(() => expect(readStoredCart()?.saleId).toBe(SALE_IDS[1]))
  })

  it('continues the saved sale after leaving and returning', async () => {
    const first = setupPaymentMethodHook()
    act(() => first.result.current.handleSelectProduct(product))
    act(() => first.result.current.handleSaveLine(resaleLine))
    await waitFor(() => expect(readStoredCart()?.saleId).toBe(SALE_IDS[0]))
    first.unmount()
    expect(analytics.endWorkflow).toHaveBeenCalledTimes(1)

    const returned = setupPaymentMethodHook()
    await waitFor(() => expect(returned.result.current.lineInputs).toEqual([resaleLine]))

    expect(analytics.startWorkflow).toHaveBeenCalledTimes(2)
    expect(analytics.startWorkflow).toHaveBeenLastCalledWith(
      expect.objectContaining({ restoredOccurrenceId: SALE_IDS[0] }),
    )
    expect(readStoredCart()?.saleId).toBe(SALE_IDS[0])
  })

  it.each([
    ['no sale ID', {}],
    ['a malformed sale ID', { saleId: 'order-1' }],
    ['a sale ID of another type', { saleId: 42 }],
  ])('restores a cart with %s in full without recording it', async (_name, cart) => {
    saveCart({ ...cart, channelId: 'channel-1', paymentMethod: 'pix' })
    const page = setupPaymentMethodHook(vi.fn().mockResolvedValue(completeOrder))

    await waitFor(() => expect(page.result.current.lineInputs).toEqual([resaleLine]))
    expect(page.result.current.channelId).toBe('channel-1')
    expect(page.result.current.paymentMethod).toBe(OrderPaymentMethod.Pix)
    expect(readStoredCart()).not.toHaveProperty('saleId')
    await confirmOrder(page)
    expect(page.result.current.registeredOrder?.id).toBe('order-1')
    expect(analytics.startWorkflow).not.toHaveBeenCalled()
    expect(analytics.completeWorkflow).not.toHaveBeenCalled()

    act(() => page.result.current.handleNewSale())
    act(() => page.result.current.handleSaveLine(resaleLine))
    expect(analytics.startWorkflow).toHaveBeenCalledTimes(1)
  })

  it('ends the sale and loads the other cart when the establishment changes', async () => {
    const page = setupPaymentMethodHook()
    act(() => page.result.current.handleSaveLine(resaleLine))
    useAuthContextMock.mockReturnValue({
      account: { establishmentId: 'establishment-2' },
    } as never)

    page.rerender()

    await waitFor(() => expect(page.result.current.lineInputs).toEqual([]))
    expect(analytics.endWorkflow).toHaveBeenCalledTimes(1)
    expect(readStoredCart()?.saleId).toBe(SALE_IDS[0])
  })

  it('continues the saved sale of the establishment it changes to', async () => {
    const page = setupPaymentMethodHook()
    act(() => page.result.current.handleSaveLine(resaleLine))
    const otherCart = JSON.stringify({
      version: 3,
      lineInputs: [resaleLine],
      products: [product],
      saleId: SALE_IDS[1],
    })
    const otherKey = getNewSaleCartStorageKey('establishment-2')
    window.localStorage.setItem(otherKey, otherCart)
    useAuthContextMock.mockReturnValue({
      account: { establishmentId: 'establishment-2' },
    } as never)

    page.rerender()

    await waitFor(() =>
      expect(analytics.startWorkflow).toHaveBeenLastCalledWith(
        expect.objectContaining({ restoredOccurrenceId: SALE_IDS[1] }),
      ),
    )
    expect(analytics.endWorkflow).toHaveBeenCalledTimes(1)
    expect(readStoredCart()?.saleId).toBe(SALE_IDS[0])
    expect(JSON.parse(window.localStorage.getItem(otherKey) ?? '{}').saleId).toBe(
      SALE_IDS[1],
    )
  })

  it.each([
    ['directly', [completeOrder], 1],
    ['on the automatic retry', [lostConnection, completeOrder], 2],
  ])(
    'records one completion when the server confirms %s',
    async (_name, results, calls) => {
      const registerOrder = vi.fn()
      for (const result of results) registerOrder.mockResolvedValueOnce(result)
      const page = setupPaymentMethodHook(registerOrder)
      act(() => page.result.current.handleSaveLine(resaleLine))

      await confirmOrder(page)

      expect(registerOrder).toHaveBeenCalledTimes(calls)
      expect(analytics.startAttempt).toHaveBeenCalledTimes(1)
      expect(analytics.completeWorkflow).toHaveBeenCalledExactlyOnceWith({
        attempt: { attempt: 1 },
        paymentMethod: OrderPaymentMethod.Pix,
        itemsCount: 1,
        hasChannel: false,
        hasCombo: false,
      })
      expect(analytics.recordFailure).not.toHaveBeenCalled()
    },
  )

  it('records the final failure once and a manual retry as the next attempt', async () => {
    const registerOrder = vi
      .fn()
      .mockResolvedValueOnce(lostConnection)
      .mockResolvedValueOnce(lostConnection)
      .mockResolvedValueOnce({ response: { isFailure: true, statusCode: 503 } })
    const page = setupPaymentMethodHook(registerOrder)
    act(() => page.result.current.handleSaveLine(resaleLine))

    await confirmOrder(page)
    expect(analytics.recordFailure).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 1 },
      phase: 'submission',
      failureCode: 'network_error',
    })

    await act(async () => page.result.current.handleRetryRegistration())
    expect(analytics.recordFailure).toHaveBeenCalledTimes(2)
    expect(analytics.recordFailure).toHaveBeenLastCalledWith({
      attempt: { attempt: 2 },
      phase: 'submission',
      failureCode: 'server_error',
      statusClass: '5xx',
    })
  })

  it('records one unknown failure when the first request or its retry throws', async () => {
    const registerOrder = vi
      .fn()
      .mockRejectedValueOnce(new Error('Falha inesperada'))
      .mockResolvedValueOnce(lostConnection)
      .mockRejectedValueOnce(new Error('Falha na repetição'))
    const page = setupPaymentMethodHook(registerOrder)
    act(() => page.result.current.handleSaveLine(resaleLine))

    await confirmOrder(page)
    expect(page.result.current.registrationError).toBe('Falha inesperada')
    await confirmOrder(page)
    expect(page.result.current.registrationError).toBe('Falha na repetição')

    expect(analytics.recordFailure.mock.calls).toEqual([
      [{ attempt: { attempt: 1 }, phase: 'submission', failureCode: 'unknown' }],
      [{ attempt: { attempt: 2 }, phase: 'submission', failureCode: 'unknown' }],
    ])
  })

  it('still shows the registered order when analytics cannot read it', async () => {
    const page = setupPaymentMethodHook()
    act(() => page.result.current.handleSaveLine(resaleLine))

    await confirmOrder(page)

    expect(page.result.current.registeredOrder).toEqual({ id: 'order-1' })
    expect(page.result.current.registrationError).toBeUndefined()
    expect(analytics.completeWorkflow).not.toHaveBeenCalled()
    expect(analytics.recordFailure).not.toHaveBeenCalled()
  })
})
