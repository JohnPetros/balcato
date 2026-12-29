import { useCallback, useEffect, useId, useRef } from 'react'

import type {
  OrderRegistrationInput,
  OrderRegistrationResult,
} from '@balcato/core/pdv/domain/structures'
import { HTTP_STATUS_CODE } from '@balcato/core/shared/constants'
import type {
  AttemptHandle,
  ProductTelemetryBlockReason,
  WorkflowHandle,
} from '@balcato/core/shared/interfaces'

import {
  getPdvActionTelemetryFailure,
  type PdvActionTelemetryFailure,
} from '@/ui/pdv/hooks/pdv-action-telemetry-failure'
import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'

type AnalyticsRef = { current: ReturnType<typeof useAnalyticsContext> }
type SaleAttempt = AttemptHandle<'sale'>
type RegisteredResult = Extract<OrderRegistrationResult, { kind: 'registered' }>
type ReviewResult = Exclude<OrderRegistrationResult, RegisteredResult>
type BlockReasons = readonly [
  ProductTelemetryBlockReason,
  ...ProductTelemetryBlockReason[],
]
type SaleOutcome =
  | { kind: 'completion'; order: RegisteredResult['order'] }
  | { kind: 'block'; reasons: BlockReasons }
  | { kind: 'failure'; failure: PdvActionTelemetryFailure }

type SaleRegistrationResponse = {
  isFailure: boolean
  result: OrderRegistrationResult | undefined
  statusCode: number
}

const REVIEW_KINDS: ReadonlySet<unknown> = new Set<ReviewResult['kind']>([
  'repriced',
  'review-required',
  'correction-required',
])
const UNKNOWN_FAILURE: SaleOutcome = {
  kind: 'failure',
  failure: { failureCode: 'unknown' },
}

export function useSaleTelemetry() {
  const analytics = useAnalyticsContext()
  const analyticsRef = useRef(analytics)
  const attemptRef = useRef<SaleAttempt | undefined>(undefined)
  const { workflowRef, ...occurrence } = useSaleOccurrence(analyticsRef)
  analyticsRef.current = analytics

  function startAttempt() {
    const workflow = workflowRef.current
    attemptRef.current = workflow
      ? observeSafely(() => analyticsRef.current.startAttempt({ workflow }))
      : undefined
  }

  /** Takes a reader, so that an unreadable response only drops the observation. */
  function recordRegistration(
    request: OrderRegistrationInput,
    readResponse: () => SaleRegistrationResponse,
  ) {
    recordOutcome(request, () => getSaleOutcome(readResponse()))
  }

  /** Only a request that threw reaches this with an open attempt. */
  function recordRequestException(request: OrderRegistrationInput) {
    recordOutcome(request, () => UNKNOWN_FAILURE)
  }

  function recordOutcome(
    request: OrderRegistrationInput,
    readOutcome: () => SaleOutcome,
  ) {
    const attempt = attemptRef.current
    attemptRef.current = undefined
    if (!attempt) return
    observeSafely(() =>
      reportOutcome(analyticsRef.current, attempt, request, readOutcome()),
    )
  }

  return { ...occurrence, recordRegistration, recordRequestException, startAttempt }
}

function useSaleOccurrence(analyticsRef: AnalyticsRef) {
  const pageId = useId()
  const saleIdRef = useRef<string | undefined>(undefined)
  const salesCountRef = useRef(0)
  const workflowRef = useRef<WorkflowHandle<'sale'> | undefined>(undefined)

  const releaseWorkflow = useCallback(
    function releaseWorkflow() {
      const workflow = workflowRef.current
      workflowRef.current = undefined
      if (workflow) observeSafely(() => analyticsRef.current.endWorkflow({ workflow }))
    },
    [analyticsRef],
  )

  const endSale = useCallback(
    function endSale() {
      releaseWorkflow()
      saleIdRef.current = undefined
    },
    [releaseWorkflow],
  )

  /** Keeps a saved ID even when analytics is unavailable during this visit. */
  const resumeSale = useCallback(
    function resumeSale(savedCart: { saleId?: string } | undefined) {
      const saleId = savedCart?.saleId
      if (!saleId) return
      saleIdRef.current = saleId
      workflowRef.current = observeSafely(() =>
        analyticsRef.current.startWorkflow({
          workflow: 'sale',
          entryKey: `sale:${pageId}:${saleId}`,
          restoredOccurrenceId: saleId,
        }),
      )
    },
    [analyticsRef, pageId],
  )

  const getSaleId = useCallback(function getSaleId() {
    return saleIdRef.current
  }, [])

  useEffect(() => releaseWorkflow, [releaseWorkflow])

  function recordLineAdded(previousLinesCount: number) {
    if (previousLinesCount > 0) return
    endSale()
    salesCountRef.current += 1
    workflowRef.current = observeSafely(() =>
      analyticsRef.current.startWorkflow({
        workflow: 'sale',
        entryKey: `sale:${pageId}:${salesCountRef.current}`,
      }),
    )
    saleIdRef.current = workflowRef.current?.occurrenceId
  }

  return { endSale, getSaleId, recordLineAdded, resumeSale, workflowRef }
}

function reportOutcome(
  analytics: AnalyticsRef['current'],
  attempt: SaleAttempt,
  request: OrderRegistrationInput,
  outcome: SaleOutcome,
) {
  if (outcome.kind === 'block') {
    analytics.recordBlock({ attempt, reasons: outcome.reasons })
    return
  }
  if (outcome.kind === 'failure') {
    analytics.recordFailure({ attempt, phase: 'submission', ...outcome.failure })
    return
  }
  analytics.completeWorkflow({
    attempt,
    paymentMethod: request.paymentMethod,
    itemsCount: outcome.order.lines.length,
    hasChannel: Boolean(outcome.order.channel),
    hasCombo: outcome.order.discounts.length > 0,
  })
}

function getSaleOutcome({
  isFailure,
  result,
  statusCode,
}: SaleRegistrationResponse): SaleOutcome {
  if (isOutdatedOrder(statusCode)) return { kind: 'block', reasons: ['order_outdated'] }
  if (isReviewResult(statusCode, isFailure, result)) return getReviewOutcome(result)
  if (isFailure || !statusCode) {
    return { kind: 'failure', failure: getPdvActionTelemetryFailure(statusCode) }
  }
  return result?.kind === 'registered'
    ? { kind: 'completion', order: result.order }
    : UNKNOWN_FAILURE
}

function isOutdatedOrder(statusCode: number) {
  return (
    statusCode === HTTP_STATUS_CODE.badRequest || statusCode === HTTP_STATUS_CODE.notFound
  )
}

/** An ordinary 409 error body has no review kind and stays a failure. */
function isReviewResult(
  statusCode: number,
  isFailure: boolean,
  result: OrderRegistrationResult | undefined,
): result is ReviewResult {
  return (
    (!isFailure || statusCode === HTTP_STATUS_CODE.conflict) &&
    REVIEW_KINDS.has(result?.kind)
  )
}

function getReviewOutcome(result: ReviewResult): SaleOutcome {
  const [firstReason, ...otherReasons] = getBlockReasons(result)
  return firstReason
    ? { kind: 'block', reasons: [firstReason, ...otherReasons] }
    : UNKNOWN_FAILURE
}

function getBlockReasons(result: ReviewResult): ProductTelemetryBlockReason[] {
  const changeKinds = new Set(result.changes.map(({ kind }) => kind))
  const hasShortage = 'shortages' in result && result.shortages.length > 0
  const hasInvalidConfiguration =
    'invalidConfigurations' in result && result.invalidConfigurations.length > 0

  return [
    ...(changeKinds.has('catalog') || changeKinds.has('channel')
      ? (['prices_changed'] as const)
      : []),
    ...(changeKinds.has('combo') ? (['combos_changed'] as const) : []),
    ...(hasShortage ? (['insufficient_stock'] as const) : []),
    ...(hasInvalidConfiguration ? (['invalid_configuration'] as const) : []),
  ]
}

/** Drops an observation that fails, so telemetry never changes the sale. */
function observeSafely<Result>(observe: () => Result): Result | undefined {
  try {
    return observe()
  } catch {
    return undefined
  }
}
