import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AccountFaker } from '@balcato/core/identity/domain/entities/fakers'
import type { AuthSession } from '@balcato/core/identity/domain/structures'
import type {
  ProductTelemetryDashboardObservation,
  WorkflowHandle,
} from '@balcato/core/shared/interfaces'
import { RestResponse } from '@balcato/core/shared/responses/rest-response'

import { ROUTES } from '@/constants/routes'
import { AUTH_IDENTITY_SERVICE, AUTH_PROVIDER } from '@/provision/auth/auth-composition'
import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'

import { ApplicationProviders } from '..'

const ACCOUNT_ID = '5b0e8c1a-7a52-4c8e-9a55-0c8f1f5d2a11'
const PRODUCTS_HEADING = { name: 'Produtos' }

const { browserEnv, posthog, FakePostHog } = vi.hoisted(() => {
  type SentEvent = { event: string; properties: Record<string, unknown> } | null
  type ClientOptions = { before_send: (event: unknown) => SentEvent }

  const posthog = {
    createdClients: 0,
    canStart: true,
    canIdentify: true,
    operations: [] as string[],
    captureTimestamps: [] as (Date | undefined)[],
    sentEvents: [] as SentEvent[],
  }

  class FakePostHog {
    private token = ''
    private distinctId = 'anonymous'
    private options: ClientOptions | undefined

    constructor() {
      posthog.createdClients += 1
      if (!posthog.canStart) throw new Error('PostHog could not start')
    }

    init(token: string, options: ClientOptions) {
      posthog.operations.push('init')
      this.token = token
      this.options = options
    }

    identify(distinctId: string) {
      posthog.operations.push('identify')
      if (!posthog.canIdentify) throw new Error('PostHog could not identify')
      this.distinctId = distinctId
    }

    reset() {
      posthog.operations.push('reset')
    }

    capture(event: string, properties: object, options?: { timestamp?: Date }) {
      posthog.operations.push('capture')
      posthog.captureTimestamps.push(options?.timestamp)
      const candidate = {
        event,
        uuid: crypto.randomUUID(),
        timestamp: options?.timestamp ?? new Date(),
        properties: {
          ...properties,
          token: this.token,
          distinct_id: this.distinctId,
          $is_identified: true,
          $process_person_profile: true,
        },
      }
      posthog.sentEvents.push(this.options?.before_send(candidate) ?? null)
    }

    get_distinct_id() {
      return this.distinctId
    }
  }

  return {
    browserEnv: {
      balcatoServerAppUrl: 'https://balcato.test',
      balcatoServerRestUrl: 'https://balcato.test/api/server',
      balcatoWebAppMode: 'prod',
      posthogEnabled: true,
      posthogProjectToken: 'phc_fixture',
      posthogApiHost: 'https://posthog.invalid',
    },
    posthog,
    FakePostHog,
  }
})

vi.mock('posthog-js', () => ({ PostHog: FakePostHog }))

vi.mock('@/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/constants')>()),
  BROWSER_ENV: browserEnv,
}))

vi.mock('@/provision/auth/auth-composition', () => ({
  AUTH_PROVIDER: {
    signIn: vi.fn(),
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(() => () => true),
    signOut: vi.fn(),
  },
  AUTH_IDENTITY_SERVICE: {
    getAccount: vi.fn(),
    requestPasswordRecovery: vi.fn(),
    resetPassword: vi.fn(),
  },
  resolveInitialAuthRedirect: () => 'none',
}))

const getSessionMock = vi.mocked(AUTH_PROVIDER.getSession)
const onAuthStateChangeMock = vi.mocked(AUTH_PROVIDER.onAuthStateChange)
const getAccountMock = vi.mocked(AUTH_IDENTITY_SERVICE.getAccount)

const SESSION: AuthSession = {
  sessionId: 'session-id',
  user: { id: ACCOUNT_ID, email: 'manager@example.com' },
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  expiresAt: new Date('2099-01-01T00:30:00.000Z'),
  absoluteExpiresAt: new Date('2099-01-08T00:00:00.000Z'),
}

const RECORD_BUTTON = { name: 'Registrar observação' }

function ObservationRecorder({
  observation,
}: {
  observation: ProductTelemetryDashboardObservation
}) {
  const { recordDashboardObservation } = useAnalyticsContext()

  return (
    <button type='button' onClick={() => recordDashboardObservation(observation)}>
      {RECORD_BUTTON.name}
    </button>
  )
}

type Analytics = ReturnType<typeof useAnalyticsContext>
type WorkflowRecorderProps = {
  restoredSaleId?: string
  steps: Record<string, (analytics: Analytics, sale?: WorkflowHandle<'sale'>) => void>
}

/** Restores its sale on mount, as the New sale page does before the account resolves. */
function WorkflowRecorder({ restoredSaleId, steps }: WorkflowRecorderProps) {
  const analytics = useAnalyticsContext()
  const analyticsRef = useRef(analytics)
  const saleRef = useRef<WorkflowHandle<'sale'> | undefined>(undefined)
  analyticsRef.current = analytics

  useEffect(() => {
    if (!restoredSaleId) return
    saleRef.current = analyticsRef.current.startWorkflow({
      workflow: 'sale',
      entryKey: 'restored-sale',
      restoredOccurrenceId: restoredSaleId,
    })
  }, [restoredSaleId])

  return Object.entries(steps).map(([name, step]) => (
    <button key={name} type='button' onClick={() => step(analytics, saleRef.current)}>
      {name}
    </button>
  ))
}

function renderProductsPage(
  observation: ProductTelemetryDashboardObservation = {
    event: 'dashboard_drill_down_selected',
    section: 'stock_attention',
    destination: 'product_recipe',
  },
  recorder?: WorkflowRecorderProps,
) {
  const rootRoute = createRootRoute({
    component: () => (
      <ApplicationProviders>
        <Outlet />
        <ObservationRecorder observation={observation} />
        {recorder ? <WorkflowRecorder {...recorder} /> : null}
      </ApplicationProviders>
    ),
  })
  const productsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.products,
    component: () => <h1>Produtos</h1>,
  })
  const ordersRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.orders,
    component: () => <h1>Pedidos</h1>,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([productsRoute, ordersRoute]),
    history: createMemoryHistory({ initialEntries: [ROUTES.products] }),
  })
  render(<RouterProvider router={router} />)
  return router
}

describe('ApplicationProviders analytics', () => {
  beforeEach(() => {
    localStorage.clear()
    browserEnv.posthogEnabled = true
    posthog.createdClients = 0
    posthog.canStart = true
    posthog.canIdentify = true
    posthog.operations = []
    posthog.captureTimestamps = []
    posthog.sentEvents = []
    getSessionMock.mockResolvedValue(SESSION)
    getAccountMock.mockResolvedValue(
      new RestResponse({
        body: AccountFaker.fake({
          id: ACCOUNT_ID,
          establishmentId: 'establishment-id',
          profile: 'manager',
        }),
      }),
    )
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('never starts PostHog while analytics is disabled', async () => {
    browserEnv.posthogEnabled = false

    renderProductsPage()
    await waitFor(() => expect(getAccountMock).toHaveBeenCalled())
    await act(async () => undefined)
    fireEvent.click(screen.getByRole('button', RECORD_BUTTON))

    expect(posthog.createdClients).toBe(0)
    expect(posthog.sentEvents).toEqual([])
  })

  it('sends the visit recorded during the PostHog download after identifying the account', async () => {
    renderProductsPage()

    await waitFor(() => expect(posthog.sentEvents).toHaveLength(1))

    expect(posthog.operations).toEqual(['init', 'identify', 'capture'])
    expect(posthog.captureTimestamps).toEqual([expect.any(Date)])
    expect(posthog.sentEvents[0]).toMatchObject({
      event: 'feature_visited',
      properties: { feature: 'products', distinct_id: ACCOUNT_ID },
    })
  })

  it('sends later visits in the same session', async () => {
    const router = renderProductsPage()
    await waitFor(() => expect(posthog.sentEvents).toHaveLength(1))

    await act(async () => {
      router.history.push(ROUTES.orders)
    })
    await waitFor(() => expect(posthog.sentEvents).toHaveLength(2))

    expect(posthog.sentEvents[1]).toMatchObject({ properties: { feature: 'orders' } })
  })

  it.each([
    {
      event: 'dashboard_drill_down_selected',
      section: 'stock_attention',
      destination: 'product_recipe',
    },
    { event: 'dashboard_period_changed', period: 'last-7-days' },
    { event: 'dashboard_source_unavailable', source: 'sales' },
    { event: 'dashboard_stale_data_presented', source: 'stock' },
    { event: 'dashboard_refreshed', period: 'today' },
    { event: 'dashboard_cost_coverage_opened', period: 'last-30-days' },
    { event: 'dashboard_cost_coverage_missing', period: 'last-90-days' },
  ] satisfies ProductTelemetryDashboardObservation[])(
    'sends $event with the resolved account context',
    async (observation) => {
      renderProductsPage(observation)
      await waitFor(() => expect(posthog.sentEvents).toHaveLength(1))

      fireEvent.click(screen.getByRole('button', RECORD_BUTTON))

      await waitFor(() => expect(posthog.sentEvents).toHaveLength(2))
      expect(posthog.sentEvents[1]?.event).toBe(observation.event)
      expect(posthog.sentEvents[1]?.properties).toEqual({
        ...observation,
        schema_version: 1,
        environment: 'prod',
        establishment_id: 'establishment-id',
        role: 'manager',
        token: 'phc_fixture',
        distinct_id: ACCOUNT_ID,
        $is_identified: true,
        $process_person_profile: true,
      })
    },
  )

  it.each([
    {
      reason: 'an unknown property',
      observation: {
        event: 'dashboard_refreshed',
        period: 'today',
        productName: 'Café secreto',
      },
    },
    {
      reason: 'a mixed section and destination pair',
      observation: {
        event: 'dashboard_drill_down_selected',
        section: 'product_ranking',
        destination: 'sales_channels',
      },
    },
    {
      reason: 'a missing period',
      observation: { event: 'dashboard_refreshed' },
    },
  ])('never captures a Dashboard observation with $reason', async ({ observation }) => {
    renderProductsPage(observation as ProductTelemetryDashboardObservation)
    await waitFor(() => expect(posthog.sentEvents).toHaveLength(1))

    fireEvent.click(screen.getByRole('button', RECORD_BUTTON))
    await act(async () => undefined)

    expect(posthog.operations.filter((operation) => operation === 'capture')).toEqual([
      'capture',
    ])
    expect(posthog.sentEvents).toHaveLength(1)
  })

  it('resets PostHog when the session ends', async () => {
    renderProductsPage()
    await waitFor(() => expect(posthog.sentEvents).toHaveLength(1))

    await act(async () => {
      for (const [notify] of onAuthStateChangeMock.mock.calls) notify('SIGNED_OUT', null)
    })

    await waitFor(() => expect(posthog.operations.at(-1)).toBe('reset'))
  })

  it('keeps the page working when PostHog cannot start', async () => {
    posthog.canStart = false

    renderProductsPage()
    await waitFor(() => expect(posthog.createdClients).toBe(1))
    await act(async () => undefined)

    fireEvent.click(screen.getByRole('button', RECORD_BUTTON))

    expect(screen.getByRole('heading', PRODUCTS_HEADING).textContent).toBe('Produtos')
    expect(posthog.sentEvents).toEqual([])
  })
  it('sends no event when the account could not be identified', async () => {
    posthog.canIdentify = false

    renderProductsPage()
    await waitFor(() => expect(posthog.operations).toContain('identify'))
    await act(async () => undefined)
    fireEvent.click(screen.getByRole('button', RECORD_BUTTON))

    expect(posthog.operations).toEqual(['init', 'identify'])
    expect(posthog.sentEvents).toEqual([])
  })
})

describe('ApplicationProviders PDV analytics', () => {
  const SALE_ID = '5b0e8c1a-7a52-4c8e-9a55-0c8f1f5d2a22'
  const SALE_DETAILS = {
    paymentMethod: 'pix',
    itemsCount: 2,
    hasChannel: true,
    hasCombo: false,
  } as const
  const CONTEXT = {
    schema_version: 1,
    environment: 'prod',
    establishment_id: 'establishment-id',
    role: 'manager',
    token: 'phc_fixture',
    distinct_id: ACCOUNT_ID,
    $is_identified: true,
    $process_person_profile: true,
  }

  function mockAccount(profile: 'manager' | 'operator') {
    getAccountMock.mockResolvedValue(
      new RestResponse({
        body: AccountFaker.fake({
          id: ACCOUNT_ID,
          establishmentId: 'establishment-id',
          profile,
        }),
      }),
    )
  }

  function workflowEvents() {
    return posthog.sentEvents.filter((sent) => sent?.event.startsWith('workflow_'))
  }

  async function renderRecorder(recorder: WorkflowRecorderProps) {
    renderProductsPage(undefined, recorder)
    await waitFor(() => expect(posthog.sentEvents).toHaveLength(1))
  }

  /** Events leave in order, so the later observation proves that the step was sent. */
  async function clickStep(name: string) {
    const markersCount = countMarkers()
    fireEvent.click(screen.getByRole('button', { name }))
    fireEvent.click(screen.getByRole('button', RECORD_BUTTON))
    await waitFor(() => expect(countMarkers()).toBe(markersCount + 1))
  }

  function countMarkers() {
    return posthog.sentEvents.filter(
      (sent) => sent?.event === 'dashboard_drill_down_selected',
    ).length
  }

  function completeSale(analytics: Analytics, sale?: WorkflowHandle<'sale'>) {
    if (!sale) throw new Error('The sale was not restored')
    analytics.completeWorkflow({
      attempt: analytics.startAttempt({ workflow: sale }),
      ...SALE_DETAILS,
    })
  }

  beforeEach(() => {
    localStorage.clear()
    browserEnv.posthogEnabled = true
    posthog.createdClients = 0
    posthog.canStart = true
    posthog.canIdentify = true
    posthog.operations = []
    posthog.captureTimestamps = []
    posthog.sentEvents = []
    getSessionMock.mockResolvedValue(SESSION)
    mockAccount('manager')
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('continues a sale restored before the account resolves, without start or duration', async () => {
    await renderRecorder({ restoredSaleId: SALE_ID, steps: { complete: completeSale } })
    expect(workflowEvents()).toEqual([])

    await clickStep('complete')

    expect(workflowEvents()).toEqual([
      expect.objectContaining({
        event: 'workflow_completed',
        properties: {
          ...CONTEXT,
          event: 'workflow_completed',
          workflow: 'sale',
          workflow_id: SALE_ID,
          attempt: 1,
          payment_method: 'pix',
          item_count: 2,
          channel_used: true,
          combo_applied: false,
        },
      }),
    ])
  })

  it('records nothing for a sale restored with an invalid ID', async () => {
    await renderRecorder({ restoredSaleId: 'order-1', steps: { complete: completeSale } })

    await clickStep('complete')

    expect(workflowEvents()).toEqual([])
  })

  it('sends a sale start, one block per attempt, a failure and a timed completion', async () => {
    await renderRecorder({
      steps: {
        sell: (analytics) => {
          const workflow = analytics.startWorkflow({ workflow: 'sale', entryKey: 'sale' })
          for (let confirmation = 0; confirmation < 2; confirmation += 1) {
            const attempt = analytics.startAttempt({ workflow })
            const reasons = ['prices_changed', 'insufficient_stock'] as const
            analytics.recordBlock({ attempt, reasons })
            analytics.recordBlock({ attempt, reasons })
          }
          analytics.recordFailure({
            attempt: analytics.startAttempt({ workflow }),
            phase: 'submission',
            failureCode: 'network_error',
          })
          completeSale(analytics, workflow)
        },
      },
    })

    await clickStep('sell')

    const events = workflowEvents()
    expect(events.map((sent) => [sent?.event, sent?.properties.attempt])).toEqual([
      ['workflow_started', undefined],
      ['workflow_blocked', 1],
      ['workflow_blocked', 2],
      ['workflow_failed', 3],
      ['workflow_completed', 4],
    ])
    const saleId = events[0]?.properties.workflow_id
    expect(events.every((sent) => sent?.properties.workflow_id === saleId)).toBe(true)
    expect(events[0]?.properties).toEqual({
      ...CONTEXT,
      event: 'workflow_started',
      workflow: 'sale',
      workflow_id: expect.any(String),
    })
    expect(events[1]?.properties).toEqual({
      ...CONTEXT,
      event: 'workflow_blocked',
      workflow: 'sale',
      workflow_id: saleId,
      attempt: 1,
      phase: 'submission',
      block_reasons: ['prices_changed', 'insufficient_stock'],
    })
    expect(events[4]?.properties.duration_ms).toEqual(expect.any(Number))
  })

  function cancelOrder(analytics: Analytics) {
    const workflow = analytics.startWorkflow({
      workflow: 'order_cancellation',
      entryKey: 'cancellation',
    })
    analytics.recordValidationFailure({
      attempt: analytics.startAttempt({ workflow }),
      fields: ['reason'],
    })
    analytics.completeWorkflow({
      attempt: analytics.startAttempt({ workflow }),
      stockOutcome: 'mixed',
    })
  }

  it('sends the cancellation of a Manager with its stock outcome and duration', async () => {
    await renderRecorder({ steps: { cancel: cancelOrder } })

    await clickStep('cancel')

    const [started, invalid, completed] = workflowEvents()
    expect(workflowEvents()).toHaveLength(3)
    expect(started?.event).toBe('workflow_started')
    const base = {
      ...CONTEXT,
      workflow: 'order_cancellation',
      workflow_id: started?.properties.workflow_id,
    }
    expect(invalid?.properties).toEqual({
      ...base,
      event: 'workflow_validation_failed',
      attempt: 1,
      fields: ['reason'],
    })
    expect(completed?.properties).toEqual({
      ...base,
      event: 'workflow_completed',
      attempt: 2,
      stock_outcome: 'mixed',
      duration_ms: expect.any(Number),
    })
  })

  it('sends a failed cancellation with its failure code and status class', async () => {
    await renderRecorder({
      steps: {
        fail: (analytics) => {
          const workflow = analytics.startWorkflow({
            workflow: 'order_cancellation',
            entryKey: 'failed-cancellation',
          })
          analytics.recordFailure({
            attempt: analytics.startAttempt({ workflow }),
            phase: 'submission',
            failureCode: 'server_error',
            statusClass: '5xx',
          })
        },
      },
    })

    await clickStep('fail')

    const [started, failed] = workflowEvents()
    expect(workflowEvents()).toHaveLength(2)
    expect(failed?.event).toBe('workflow_failed')
    expect(failed?.properties).toEqual({
      ...CONTEXT,
      event: 'workflow_failed',
      workflow: 'order_cancellation',
      workflow_id: started?.properties.workflow_id,
      attempt: 1,
      phase: 'submission',
      failure_code: 'server_error',
      status_class: '5xx',
    })
  })

  it('never sends a cancellation of an Operator, but sends their sale', async () => {
    mockAccount('operator')
    await renderRecorder({
      steps: {
        cancel: cancelOrder,
        sell: (analytics) =>
          analytics.startWorkflow({ workflow: 'sale', entryKey: 'operator-sale' }),
      },
    })

    await clickStep('cancel')
    await clickStep('sell')

    expect(workflowEvents()).toHaveLength(1)
    expect(workflowEvents()[0]?.properties).toMatchObject({
      workflow: 'sale',
      role: 'operator',
    })
  })

  it('drops invalid values and never forwards private or unknown properties', async () => {
    const secret = 'Pedido secreto'
    await renderRecorder({
      steps: {
        emit: (analytics) => {
          const workflow = analytics.startWorkflow({ workflow: 'sale', entryKey: 'sale' })
          const attempt = () => analytics.startAttempt({ workflow })
          const complete = analytics.completeWorkflow as (input: unknown) => void
          const block = analytics.recordBlock as (input: unknown) => void
          complete({ attempt: attempt(), ...SALE_DETAILS, paymentMethod: secret })
          complete({ attempt: attempt(), ...SALE_DETAILS, itemsCount: 0 })
          complete({ attempt: attempt() })
          block({ attempt: attempt(), reasons: [secret] })
          block({ attempt: attempt(), reasons: [] })
          complete({
            attempt: attempt(),
            ...SALE_DETAILS,
            productName: secret,
            total: 42,
          })
        },
      },
    })

    await clickStep('emit')

    const captured = workflowEvents()
    expect(captured.map((sent) => sent?.event)).toEqual([
      'workflow_started',
      'workflow_completed',
    ])
    expect(JSON.stringify(posthog.sentEvents)).not.toContain(secret)
    expect(captured[1]?.properties).not.toHaveProperty('total')
  })

  it('never throws when PostHog cannot start', async () => {
    posthog.canStart = false
    const onFinish = vi.fn()
    renderProductsPage(undefined, {
      restoredSaleId: SALE_ID,
      steps: {
        run: (analytics, sale) => {
          completeSale(analytics, sale)
          cancelOrder(analytics)
          onFinish()
        },
      },
    })
    await waitFor(() => expect(posthog.createdClients).toBe(1))
    await act(async () => undefined)

    fireEvent.click(screen.getByRole('button', { name: 'run' }))

    expect(onFinish).toHaveBeenCalledOnce()
    expect(posthog.sentEvents).toEqual([])
  })
})
