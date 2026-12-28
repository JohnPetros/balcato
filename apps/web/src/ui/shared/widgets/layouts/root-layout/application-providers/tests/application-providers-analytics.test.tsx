import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AccountFaker } from '@balcato/core/identity/domain/entities/fakers'
import type { AuthSession } from '@balcato/core/identity/domain/structures'
import type { ProductTelemetryDashboardObservation } from '@balcato/core/shared/interfaces'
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

function renderProductsPage(
  observation: ProductTelemetryDashboardObservation = {
    event: 'dashboard_drill_down_selected',
    section: 'stock_attention',
    destination: 'product_recipe',
  },
) {
  const rootRoute = createRootRoute({
    component: () => (
      <ApplicationProviders>
        <Outlet />
        <ObservationRecorder observation={observation} />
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
