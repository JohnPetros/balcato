import { useEffect, useId, useRef } from 'react'
import type { FieldErrors } from 'react-hook-form'

import { UserProfile } from '@balcato/core/identity/domain/structures'
import type {
  AttemptHandle,
  ProductTelemetryFieldName,
  ProductTelemetryStockOutcome,
  WorkflowHandle,
} from '@balcato/core/shared/interfaces'
import type { CancelOrderInput } from '@balcato/validation'

import { getPdvActionTelemetryFailure } from '@/ui/pdv/hooks/pdv-action-telemetry-failure'
import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'
import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'

type AnalyticsRef = { current: ReturnType<typeof useAnalyticsContext> }
type CancellationAttempt = AttemptHandle<'order_cancellation'>
type CancellationField = ProductTelemetryFieldName<'order_cancellation'>

const CANCELLATION_FIELDS = [
  'reason',
  'lineDispositions',
] as const satisfies readonly CancellationField[]

export function useCancelOrderTelemetry(isOpen: boolean) {
  const analytics = useAnalyticsContext()
  const analyticsRef = useRef(analytics)
  const workflowRef = useCancellationOccurrence(isOpen, analyticsRef)
  analyticsRef.current = analytics

  function startAttempt(): CancellationAttempt | undefined {
    const workflow = workflowRef.current
    return workflow
      ? observeSafely(() => analyticsRef.current.startAttempt({ workflow }))
      : undefined
  }

  function recordInvalidSubmit(errors: FieldErrors<CancelOrderInput>) {
    const attempt = startAttempt()
    const [firstField, ...otherFields] = CANCELLATION_FIELDS.filter((field) =>
      Boolean(errors[field]),
    )
    if (!attempt || !firstField) return
    observeSafely(() =>
      analyticsRef.current.recordValidationFailure({
        attempt,
        fields: [firstField, ...otherFields],
      }),
    )
  }

  function recordCompletion(
    attempt: CancellationAttempt | undefined,
    lineDispositions: CancelOrderInput['lineDispositions'],
  ) {
    if (!attempt) return
    observeSafely(() =>
      analyticsRef.current.completeWorkflow({
        attempt,
        stockOutcome: getStockOutcome(lineDispositions),
      }),
    )
  }

  /** A missing status means that the request failed before any response. */
  function recordFailure(
    attempt: CancellationAttempt | undefined,
    statusCode: number | undefined,
  ) {
    if (!attempt) return
    observeSafely(() =>
      analyticsRef.current.recordFailure({
        attempt,
        phase: 'submission',
        ...(statusCode === undefined
          ? { failureCode: 'unknown' as const }
          : getPdvActionTelemetryFailure(statusCode)),
      }),
    )
  }

  return { recordCompletion, recordFailure, recordInvalidSubmit, startAttempt }
}

/** Each opening by a Manager is one occurrence, which ends with the dialog. */
function useCancellationOccurrence(isOpen: boolean, analyticsRef: AnalyticsRef) {
  const { account } = useAuthContext()
  const dialogId = useId()
  const openingRef = useRef(0)
  const workflowRef = useRef<WorkflowHandle<'order_cancellation'> | undefined>(undefined)
  const canRecord = isOpen && account?.profile === UserProfile.Manager

  useEffect(() => {
    if (!canRecord) {
      openingRef.current += 1
      return
    }

    const workflow = observeSafely(() =>
      analyticsRef.current.startWorkflow({
        workflow: 'order_cancellation',
        entryKey: `order-cancellation:${dialogId}:${openingRef.current}`,
      }),
    )
    workflowRef.current = workflow

    return () => {
      workflowRef.current = undefined
      if (workflow) observeSafely(() => analyticsRef.current.endWorkflow({ workflow }))
    }
  }, [analyticsRef, canRecord, dialogId])

  return workflowRef
}

function getStockOutcome(
  lineDispositions: CancelOrderInput['lineDispositions'],
): ProductTelemetryStockOutcome {
  const dispositions = new Set(lineDispositions.map(({ disposition }) => disposition))
  if (dispositions.size > 1) return 'mixed'
  return dispositions.has('loss') ? 'all_loss' : 'all_returned'
}

/** Drops an observation that fails, so telemetry never changes the cancellation. */
function observeSafely<Result>(observe: () => Result): Result | undefined {
  try {
    return observe()
  } catch {
    return undefined
  }
}
