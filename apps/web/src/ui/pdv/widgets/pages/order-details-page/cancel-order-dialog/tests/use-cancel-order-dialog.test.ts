import { RestResponse } from '@balcato/core/shared/responses/rest-response'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, act } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useCancelOrderAction } from '@/ui/pdv/hooks/use-cancel-order-action'
import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'
import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { useCancelOrderDialog } from '../use-cancel-order-dialog'

vi.mock('@/ui/pdv/hooks/use-cancel-order-action', () => ({
  useCancelOrderAction: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-analytics-context', () => ({
  useAnalyticsContext: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-auth-context', () => ({ useAuthContext: vi.fn() }))
vi.mock('@/ui/shared/hooks/use-rest-context', () => ({ useRestContext: vi.fn() }))

const useAnalyticsContextMock = vi.mocked(useAnalyticsContext)
const useAuthContextMock = vi.mocked(useAuthContext)
const useCancelOrderActionMock = vi.mocked(useCancelOrderAction)
const useRestContextMock = vi.mocked(useRestContext)

const order = {
  id: 'order-1',
  sequenceNumber: 124,
  createdAt: new Date('2026-07-24T15:42:00.000Z'),
  total: 42.56,
  lines: [{}, {}],
} as never

function createAnalytics() {
  let attemptsCount = 0
  return {
    completeWorkflow: vi.fn(),
    endWorkflow: vi.fn(),
    recordFailure: vi.fn(),
    recordValidationFailure: vi.fn(),
    startAttempt: vi.fn(() => {
      attemptsCount += 1
      return { attempt: attemptsCount }
    }),
    startWorkflow: vi.fn(() => ({ occurrenceId: 'id' })),
  }
}

let analytics: ReturnType<typeof createAnalytics>

describe('useCancelOrderDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    analytics = createAnalytics()
    useAnalyticsContextMock.mockReturnValue(analytics as never)
    useAuthContextMock.mockReturnValue({ account: { profile: 'manager' } } as never)
    useCancelOrderActionMock.mockReturnValue({
      cancelOrder: vi.fn().mockResolvedValue(undefined),
      cancelOrderError: null,
      failureStatusCodeRef: { current: undefined },
      isCancelingOrder: false,
    })
  })

  it('submits one disposition for every line and closes after success', async () => {
    const onOpenChange = vi.fn()
    const onSuccess = vi.fn()
    const { result } = renderHook(() =>
      useCancelOrderDialog({ onOpenChange, onSuccess, open: true, order }),
    )
    await act(async () => {
      await result.current.register('reason').onChange({
        target: { name: 'reason', value: '  pedido duplicado  ' },
        type: 'change',
      })
      await result.current.handleSubmit({ preventDefault: vi.fn() } as never)
    })
    expect(
      useCancelOrderActionMock.mock.results[0]?.value.cancelOrder,
    ).toHaveBeenCalledWith({
      orderId: 'order-1',
      reason: 'pedido duplicado',
      lineDispositions: [
        { linePosition: 0, disposition: 'return' },
        { linePosition: 1, disposition: 'return' },
      ],
    })
    expect(onSuccess).toHaveBeenCalledOnce()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('keeps the line choices after an error so the manager can retry', async () => {
    const cancelOrder = vi
      .fn()
      .mockRejectedValueOnce(new Error('Falha temporária'))
      .mockResolvedValueOnce(undefined)
    useCancelOrderActionMock.mockReturnValue({
      cancelOrder,
      cancelOrderError: null,
      failureStatusCodeRef: { current: undefined },
      isCancelingOrder: false,
    })
    const { result } = renderHook(() =>
      useCancelOrderDialog({
        onOpenChange: vi.fn(),
        onSuccess: vi.fn(),
        open: true,
        order,
      }),
    )

    await act(async () => {
      await result.current.register('lineDispositions.0.disposition').onChange({
        target: { name: 'lineDispositions.0.disposition', value: 'loss' },
        type: 'change',
      })
      await result.current.handleSubmit({ preventDefault: vi.fn() } as never)
    })

    expect(cancelOrder).toHaveBeenNthCalledWith(1, {
      orderId: 'order-1',
      reason: undefined,
      lineDispositions: [
        { linePosition: 0, disposition: 'loss' },
        { linePosition: 1, disposition: 'return' },
      ],
    })

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() } as never)
    })

    expect(cancelOrder).toHaveBeenNthCalledWith(2, {
      orderId: 'order-1',
      reason: undefined,
      lineDispositions: [
        { linePosition: 0, disposition: 'loss' },
        { linePosition: 1, disposition: 'return' },
      ],
    })
  })
  it('records one result per submission and completes before closing', async () => {
    const failureStatusCodeRef: { current: number | undefined } = { current: undefined }
    const cancelOrder = vi
      .fn()
      .mockImplementationOnce(async () => {
        failureStatusCodeRef.current = 503
        throw new Error('Falha temporária')
      })
      .mockResolvedValueOnce(undefined)
    useCancelOrderActionMock.mockReturnValue({
      cancelOrder,
      cancelOrderError: null,
      failureStatusCodeRef,
      isCancelingOrder: false,
    })
    const onOpenChange = vi.fn()
    const { result } = renderHook(() =>
      useCancelOrderDialog({ onOpenChange, onSuccess: vi.fn(), open: true, order }),
    )

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() } as never)
    })
    expect(result.current.errorMessage).toBe('Falha temporária')
    expect(analytics.recordFailure).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 1 },
      phase: 'submission',
      failureCode: 'server_error',
      statusClass: '5xx',
    })

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() } as never)
    })
    expect(analytics.completeWorkflow).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 2 },
      stockOutcome: 'all_returned',
    })
    expect(analytics.completeWorkflow.mock.invocationCallOrder[0]).toBeLessThan(
      onOpenChange.mock.invocationCallOrder[0] ?? 0,
    )
    expect(analytics.recordFailure).toHaveBeenCalledTimes(1)
  })

  it('records the status of a failed request made by the real cancel action', async () => {
    const { useCancelOrderAction: useRealCancelOrderAction } = await vi.importActual<
      typeof import('@/ui/pdv/hooks/use-cancel-order-action')
    >('@/ui/pdv/hooks/use-cancel-order-action')
    useCancelOrderActionMock.mockImplementation(useRealCancelOrderAction)
    const cancelOrder = vi
      .fn()
      .mockResolvedValue(
        new RestResponse({ errorMessage: 'Serviço indisponível', statusCode: 503 }),
      )
    useRestContextMock.mockReturnValue({ pdvService: { cancelOrder } } as never)
    const queryClient = new QueryClient()
    const { result } = renderHook(
      () =>
        useCancelOrderDialog({
          onOpenChange: vi.fn(),
          onSuccess: vi.fn(),
          open: true,
          order,
        }),
      {
        wrapper: ({ children }: { children: ReactNode }) =>
          createElement(QueryClientProvider, { client: queryClient }, children),
      },
    )

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() } as never)
    })

    expect(cancelOrder).toHaveBeenCalledOnce()
    expect(analytics.recordFailure).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 1 },
      phase: 'submission',
      failureCode: 'server_error',
      statusClass: '5xx',
    })
    expect(analytics.completeWorkflow).not.toHaveBeenCalled()
  })

  it('records the invalid field of a rejected submission without its value', async () => {
    const { result } = renderHook(() =>
      useCancelOrderDialog({
        onOpenChange: vi.fn(),
        onSuccess: vi.fn(),
        open: true,
        order,
      }),
    )

    await act(async () => {
      await result.current.register('reason').onChange({
        target: { name: 'reason', value: 'x'.repeat(501) },
        type: 'change',
      })
      await result.current.handleSubmit({ preventDefault: vi.fn() } as never)
    })

    expect(result.current.fieldError).toBe('O motivo deve ter no máximo 500 caracteres.')
    expect(analytics.recordValidationFailure).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 1 },
      fields: ['reason'],
    })
    expect(
      useCancelOrderActionMock.mock.results[0]?.value.cancelOrder,
    ).not.toHaveBeenCalled()
  })

  it('still cancels when analytics fails', async () => {
    analytics.completeWorkflow.mockImplementation(() => {
      throw new Error('unavailable')
    })
    const onSuccess = vi.fn()
    const { result } = renderHook(() =>
      useCancelOrderDialog({ onOpenChange: vi.fn(), onSuccess, open: true, order }),
    )

    await act(async () => {
      await result.current.handleSubmit({ preventDefault: vi.fn() } as never)
    })

    expect(onSuccess).toHaveBeenCalledOnce()
    expect(result.current.errorMessage).toBeNull()
  })
})
