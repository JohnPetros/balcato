import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'
import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'

import { useCancelOrderTelemetry } from '../use-cancel-order-telemetry'

vi.mock('@/ui/shared/hooks/use-analytics-context', () => ({
  useAnalyticsContext: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-auth-context', () => ({ useAuthContext: vi.fn() }))

const useAnalyticsContextMock = vi.mocked(useAnalyticsContext)
const useAuthContextMock = vi.mocked(useAuthContext)

const ATTEMPT = { attempt: 1 }
const RETURNED_LINE = { linePosition: 0, disposition: 'return' } as const
const LOST_LINE = { linePosition: 1, disposition: 'loss' } as const

function createAnalytics() {
  return {
    completeWorkflow: vi.fn(),
    endWorkflow: vi.fn(),
    recordFailure: vi.fn(),
    recordValidationFailure: vi.fn(),
    startAttempt: vi.fn(() => ATTEMPT),
    startWorkflow: vi.fn((_input: { entryKey: string }) => ({ occurrenceId: 'id' })),
  }
}

let analytics: ReturnType<typeof createAnalytics>

function renderTelemetry(isOpen = true) {
  return renderHook(({ open }) => useCancelOrderTelemetry(open), {
    initialProps: { open: isOpen },
  })
}

describe('useCancelOrderTelemetry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    analytics = createAnalytics()
    useAnalyticsContextMock.mockReturnValue(analytics as never)
    useAuthContextMock.mockReturnValue({ account: { profile: 'manager' } } as never)
  })

  it('starts a new cancellation on each opening and ends it on closing', () => {
    const { rerender, unmount } = renderTelemetry(false)
    expect(analytics.startWorkflow).not.toHaveBeenCalled()

    rerender({ open: true })
    rerender({ open: false })
    rerender({ open: true })

    expect(analytics.startWorkflow).toHaveBeenCalledTimes(2)
    const entryKeys = analytics.startWorkflow.mock.calls.map(([input]) => input.entryKey)
    expect(new Set(entryKeys).size).toBe(2)
    expect(analytics.endWorkflow).toHaveBeenCalledTimes(1)
    unmount()
    expect(analytics.endWorkflow).toHaveBeenCalledTimes(2)
    expect(analytics.completeWorkflow).not.toHaveBeenCalled()
  })

  it.each([{ profile: 'operator' }, undefined])(
    'records nothing for the account %o',
    (account) => {
      useAuthContextMock.mockReturnValue({ account } as never)
      const { result } = renderTelemetry()

      const operatorAttempt = result.current.startAttempt()
      result.current.recordCompletion(operatorAttempt, [RETURNED_LINE])
      result.current.recordFailure(operatorAttempt, 503)
      result.current.recordInvalidSubmit({ reason: { type: 'too_big' } })

      expect(operatorAttempt).toBeUndefined()
      for (const method of Object.values(analytics)) expect(method).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['all_returned', [RETURNED_LINE]],
    ['all_loss', [LOST_LINE]],
    ['mixed', [RETURNED_LINE, LOST_LINE]],
  ] as const)('completes with the stock outcome %s', (stockOutcome, dispositions) => {
    const { result } = renderTelemetry()

    result.current.recordCompletion(result.current.startAttempt(), [...dispositions])

    expect(analytics.completeWorkflow).toHaveBeenCalledExactlyOnceWith({
      attempt: ATTEMPT,
      stockOutcome,
    })
  })

  it('records only the names of the invalid fields', () => {
    const { result } = renderTelemetry()

    result.current.recordInvalidSubmit({
      reason: { type: 'too_big', message: 'texto privado' },
      lineDispositions: { type: 'custom' },
    })
    result.current.recordInvalidSubmit({})

    expect(analytics.recordValidationFailure).toHaveBeenCalledExactlyOnceWith({
      attempt: ATTEMPT,
      fields: ['reason', 'lineDispositions'],
    })
  })

  it.each([
    [undefined, { failureCode: 'unknown' }],
    [0, { failureCode: 'network_error' }],
    [400, { failureCode: 'invalid_input', statusClass: '4xx' }],
    [404, { failureCode: 'unknown', statusClass: '4xx' }],
    [409, { failureCode: 'conflict', statusClass: '4xx' }],
    [500, { failureCode: 'server_error', statusClass: '5xx' }],
    [600, { failureCode: 'unknown' }],
  ])('maps the status %s to a safe failure', (statusCode, failure) => {
    const { result } = renderTelemetry()

    result.current.recordFailure(result.current.startAttempt(), statusCode)

    expect(analytics.recordFailure).toHaveBeenCalledExactlyOnceWith({
      attempt: ATTEMPT,
      phase: 'submission',
      ...failure,
    })
  })

  it('never throws when analytics fails or the choices are unreadable', () => {
    const { result } = renderTelemetry()
    analytics.recordFailure.mockImplementation(() => {
      throw new Error('unavailable')
    })

    expect(() => {
      result.current.recordCompletion(ATTEMPT as never, undefined as never)
      result.current.recordFailure(ATTEMPT as never, 503)
    }).not.toThrow()
    expect(analytics.completeWorkflow).not.toHaveBeenCalled()
  })
})
