import { OrderPaymentMethod } from '@balcato/core/pdv/domain/structures'
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'

import { useSaleTelemetry } from '../use-sale-telemetry'

vi.mock('@/ui/shared/hooks/use-analytics-context', () => ({
  useAnalyticsContext: vi.fn(),
}))

const useAnalyticsContextMock = vi.mocked(useAnalyticsContext)

const SALE_ID = '5b0e8c1a-7a52-4c8e-9a55-0c8f1f5d2a11'
const REQUEST = {
  idempotencyKey: 'key-1',
  lines: [],
  paymentMethod: OrderPaymentMethod.CreditCard,
  previewToken: 'preview-token',
}
const CATALOG_CHANGE = { kind: 'catalog' }
const CHANNEL_CHANGE = { kind: 'channel' }
const COMBO_CHANGE = { kind: 'combo' }

function createAnalytics() {
  let salesCount = 0
  let attemptsCount = 0
  return {
    completeWorkflow: vi.fn(),
    endWorkflow: vi.fn(),
    recordBlock: vi.fn(),
    recordFailure: vi.fn(),
    startAttempt: vi.fn(() => {
      attemptsCount += 1
      return { attempt: attemptsCount }
    }),
    startWorkflow: vi.fn((input: { restoredOccurrenceId?: string }) => {
      salesCount += 1
      return { occurrenceId: input.restoredOccurrenceId ?? `sale-${salesCount}` }
    }),
  }
}

type Analytics = ReturnType<typeof createAnalytics>
let analytics: Analytics

function renderStartedSale() {
  const hook = renderHook(() => useSaleTelemetry())
  act(() => hook.result.current.recordLineAdded(0))
  return hook
}

function recordResponse(
  hook: ReturnType<typeof renderStartedSale>,
  statusCode: number,
  result?: unknown,
) {
  hook.result.current.startAttempt()
  hook.result.current.recordRegistration(REQUEST, () => ({
    isFailure: statusCode === 0 || statusCode >= 400,
    result: result as never,
    statusCode,
  }))
}

function countResults() {
  return (
    analytics.completeWorkflow.mock.calls.length +
    analytics.recordBlock.mock.calls.length +
    analytics.recordFailure.mock.calls.length
  )
}

describe('useSaleTelemetry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    analytics = createAnalytics()
    useAnalyticsContextMock.mockReturnValue(analytics as never)
  })

  it('records nothing until a sale starts', () => {
    const { result } = renderHook(() => useSaleTelemetry())

    act(() => {
      result.current.startAttempt()
      result.current.recordRequestException(REQUEST)
    })

    expect(analytics.startWorkflow).not.toHaveBeenCalled()
    expect(analytics.startAttempt).not.toHaveBeenCalled()
    expect(countResults()).toBe(0)
    expect(result.current.getSaleId()).toBeUndefined()
  })

  it('gives each new sale its own entry and ends the previous one', () => {
    const { result } = renderStartedSale()
    expect(result.current.getSaleId()).toBe('sale-1')

    act(() => result.current.recordLineAdded(1))
    expect(analytics.startWorkflow).toHaveBeenCalledTimes(1)
    act(() => result.current.endSale())
    expect(result.current.getSaleId()).toBeUndefined()
    act(() => result.current.recordLineAdded(0))

    expect(result.current.getSaleId()).toBe('sale-2')
    expect(analytics.endWorkflow).toHaveBeenCalledTimes(1)
    const [first, second] = analytics.startWorkflow.mock.calls.map(
      ([input]) => input as unknown as { entryKey: string },
    )
    expect(first?.entryKey).not.toBe(second?.entryKey)
  })

  it('continues a saved sale and keeps its ID while analytics is unavailable', () => {
    analytics.startWorkflow.mockReturnValue({ occurrenceId: undefined } as never)
    const { result } = renderHook(() => useSaleTelemetry())

    act(() => result.current.resumeSale({ saleId: SALE_ID }))

    expect(analytics.startWorkflow).toHaveBeenCalledWith(
      expect.objectContaining({ workflow: 'sale', restoredOccurrenceId: SALE_ID }),
    )
    expect(result.current.getSaleId()).toBe(SALE_ID)
  })

  it('ends the local sale when the page is left', () => {
    const { unmount } = renderStartedSale()

    unmount()

    expect(analytics.endWorkflow).toHaveBeenCalledTimes(1)
  })

  it.each([
    {
      name: 'a channel and a Combo',
      order: {
        channel: { channelId: 'channel-1' },
        discounts: [{ discountId: 'combo-1' }],
        lines: [{ quantity: 3 }, { quantity: 2 }],
      },
      expected: { itemsCount: 2, hasChannel: true, hasCombo: true },
    },
    {
      name: 'neither a channel nor a Combo',
      order: { discounts: [], lines: [{ quantity: 5 }] },
      expected: { itemsCount: 1, hasChannel: false, hasCombo: false },
    },
  ])('completes an order with $name, counting lines', ({ order, expected }) => {
    recordResponse(renderStartedSale(), 201, {
      kind: 'registered',
      order,
      replayed: true,
    })

    expect(analytics.completeWorkflow).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 1 },
      paymentMethod: OrderPaymentMethod.CreditCard,
      ...expected,
    })
    expect(countResults()).toBe(1)
  })

  it.each([
    [200, { kind: 'repriced', changes: [CATALOG_CHANGE] }, ['prices_changed']],
    [409, { kind: 'repriced', changes: [CHANNEL_CHANGE] }, ['prices_changed']],
    [409, { kind: 'repriced', changes: [COMBO_CHANGE] }, ['combos_changed']],
    [
      409,
      { kind: 'review-required', changes: [], shortages: [{}] },
      ['insufficient_stock'],
    ],
    [
      200,
      {
        kind: 'correction-required',
        changes: [],
        shortages: [],
        invalidConfigurations: [{}],
      },
      ['invalid_configuration'],
    ],
    [
      409,
      {
        kind: 'correction-required',
        changes: [CATALOG_CHANGE, CHANNEL_CHANGE, COMBO_CHANGE],
        shortages: [{}, {}],
        invalidConfigurations: [{}],
      },
      ['prices_changed', 'combos_changed', 'insufficient_stock', 'invalid_configuration'],
    ],
    [400, { message: 'expired' }, ['order_outdated']],
    [404, { message: 'missing' }, ['order_outdated']],
  ])('blocks a %i response with every reason in %o', (statusCode, body, reasons) => {
    recordResponse(renderStartedSale(), statusCode, body)

    expect(analytics.recordBlock).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 1 },
      reasons,
    })
    expect(countResults()).toBe(1)
  })

  it.each([
    [0, undefined, { failureCode: 'network_error' }],
    [401, undefined, { failureCode: 'unauthorized', statusClass: '4xx' }],
    [403, undefined, { failureCode: 'forbidden', statusClass: '4xx' }],
    [409, { message: 'reused key' }, { failureCode: 'conflict', statusClass: '4xx' }],
    [422, undefined, { failureCode: 'invalid_input', statusClass: '4xx' }],
    [429, undefined, { failureCode: 'rate_limited', statusClass: '4xx' }],
    [418, undefined, { failureCode: 'unknown', statusClass: '4xx' }],
    [503, undefined, { failureCode: 'server_error', statusClass: '5xx' }],
    [
      409,
      { kind: 'review-required', changes: [], shortages: [] },
      { failureCode: 'unknown' },
    ],
    [200, { kind: 'other' }, { failureCode: 'unknown' }],
  ])('records a %i response with body %o as a failure', (statusCode, body, failure) => {
    recordResponse(renderStartedSale(), statusCode, body)

    expect(analytics.recordFailure).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 1 },
      phase: 'submission',
      ...failure,
    })
    expect(countResults()).toBe(1)
  })

  it('records one unknown failure when the request throws', () => {
    const { result } = renderStartedSale()

    result.current.startAttempt()
    result.current.recordRequestException(REQUEST)
    result.current.recordRequestException(REQUEST)

    expect(analytics.recordFailure).toHaveBeenCalledExactlyOnceWith({
      attempt: { attempt: 1 },
      phase: 'submission',
      failureCode: 'unknown',
    })
  })

  it('drops an unreadable result without throwing or recording a second one', () => {
    const { result } = renderStartedSale()

    result.current.startAttempt()
    expect(() =>
      result.current.recordRegistration(REQUEST, () => {
        throw new Error('unreadable')
      }),
    ).not.toThrow()
    result.current.recordRequestException(REQUEST)

    expect(countResults()).toBe(0)
  })

  it('never throws when analytics itself fails', () => {
    analytics.startWorkflow.mockImplementation(() => {
      throw new Error('unavailable')
    })

    const { result } = renderStartedSale()

    expect(() => result.current.startAttempt()).not.toThrow()
    expect(result.current.getSaleId()).toBeUndefined()
  })
})
