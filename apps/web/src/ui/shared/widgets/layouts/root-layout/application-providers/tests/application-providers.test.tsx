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
import { RestResponse } from '@balcato/core/shared/responses/rest-response'

import { ROUTES } from '@/constants/routes'
import { AUTH_IDENTITY_SERVICE, AUTH_PROVIDER } from '@/provision/auth/auth-composition'
import { createPostHogProductTelemetryProvider } from '@/provision/telemetry/posthog-product-telemetry-provider'
import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'

import { ApplicationProviders } from '..'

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

vi.mock('@/provision/telemetry/posthog-product-telemetry-provider', () => ({
  createPostHogProductTelemetryProvider: vi.fn(),
}))

const createPostHogProductTelemetryProviderMock = vi.mocked(
  createPostHogProductTelemetryProvider,
)
const getSessionMock = vi.mocked(AUTH_PROVIDER.getSession)
const getAccountMock = vi.mocked(AUTH_IDENTITY_SERVICE.getAccount)

const SESSION: AuthSession = {
  sessionId: 'session-id',
  user: { id: 'manager-id', email: 'manager@example.com' },
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  expiresAt: new Date('2099-01-01T00:30:00.000Z'),
  absoluteExpiresAt: new Date('2099-01-08T00:00:00.000Z'),
}

function createTelemetryRuntime(): ReturnType<
  typeof createPostHogProductTelemetryProvider
> {
  return {
    activate: vi.fn(),
    reconcileIdentity: vi.fn(),
    suspend: vi.fn(),
    subscribeToPeerInvalidation: vi.fn(() => () => undefined),
    dispose: vi.fn(),
    startWorkflow: vi.fn(),
    startAttempt: vi.fn(),
    recordValidationFailure: vi.fn(),
    recordBlock: vi.fn(),
    recordFailure: vi.fn(),
    completeWorkflow: vi.fn(),
    endWorkflow: vi.fn(),
    recordEmailConfirmation: vi.fn(),
    recordAccountActivationFailure: vi.fn(),
    recordFeatureVisit: vi.fn(),
    recordDashboardObservation: vi.fn(),
  }
}

function createDeferred() {
  let resolve: () => void = () => undefined
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

function RefreshRecorder() {
  const { recordDashboardObservation } = useAnalyticsContext()

  return (
    <button
      type='button'
      onClick={() =>
        recordDashboardObservation({
          event: 'dashboard_refreshed',
          period: 'last-7-days',
        })
      }
    >
      Registrar atualização
    </button>
  )
}

function renderApplication(initialPath: string, productsGuard?: Promise<void>) {
  const rootRoute = createRootRoute({
    component: () => (
      <ApplicationProviders>
        <Outlet />
        <RefreshRecorder />
      </ApplicationProviders>
    ),
  })
  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.login,
    component: () => <h1>Entrar</h1>,
  })
  const productsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: ROUTES.products,
    beforeLoad: () => productsGuard,
    component: () => <h1>Produtos</h1>,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([loginRoute, productsRoute]),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })
  render(<RouterProvider router={router} />)
  return router
}

function getFeatureVisitMock() {
  const runtime = createPostHogProductTelemetryProviderMock.mock.results[0]?.value as
    | ReturnType<typeof createPostHogProductTelemetryProvider>
    | undefined
  return vi.mocked(runtime?.recordFeatureVisit)
}

describe('ApplicationProviders', () => {
  beforeEach(() => {
    createPostHogProductTelemetryProviderMock.mockImplementation(createTelemetryRuntime)
    getSessionMock.mockResolvedValue(SESSION)
    getAccountMock.mockResolvedValue(
      new RestResponse({
        body: AccountFaker.fake({ id: 'manager-id', profile: 'manager' }),
      }),
    )
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('records no feature visit while a route guard is still pending', async () => {
    const productsGuard = createDeferred()
    const router = renderApplication(ROUTES.login, productsGuard.promise)
    expect((await screen.findByRole('heading', { name: 'Entrar' })).textContent).toBe(
      'Entrar',
    )
    await waitFor(() => expect(getAccountMock).toHaveBeenCalled())

    await act(async () => {
      router.history.push(ROUTES.products)
    })
    await waitFor(() => expect(router.state.status).toBe('pending'))

    expect(getFeatureVisitMock()).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Entrar' }).textContent).toBe('Entrar')

    await act(async () => {
      productsGuard.resolve()
    })
    expect((await screen.findByRole('heading', { name: 'Produtos' })).textContent).toBe(
      'Produtos',
    )
    await waitFor(() => expect(getFeatureVisitMock()).toHaveBeenCalledTimes(1))
    expect(getFeatureVisitMock()).toHaveBeenCalledWith(
      expect.objectContaining({ feature: 'products' }),
    )
  })

  it('records one visit for a resolved authorized destination and none on rerender', async () => {
    const router = renderApplication(ROUTES.products)
    expect((await screen.findByRole('heading', { name: 'Produtos' })).textContent).toBe(
      'Produtos',
    )
    await waitFor(() => expect(getFeatureVisitMock()).toHaveBeenCalledTimes(1))
    expect(getFeatureVisitMock()).toHaveBeenCalledWith({
      feature: 'products',
      entryKey: expect.any(String),
    })

    await act(async () => {
      router.history.push(`${ROUTES.products}?search=tea`)
    })
    await waitFor(() =>
      expect(router.state.resolvedLocation?.search).toEqual({ search: 'tea' }),
    )
    await act(async () => {
      await router.invalidate()
    })

    expect(getFeatureVisitMock()).toHaveBeenCalledTimes(1)
  })

  it('records no visit for a resolved route that is not a feature destination', async () => {
    renderApplication(ROUTES.login)
    expect((await screen.findByRole('heading', { name: 'Entrar' })).textContent).toBe(
      'Entrar',
    )
    await waitFor(() => expect(getAccountMock).toHaveBeenCalled())
    await act(async () => undefined)

    expect(getFeatureVisitMock()).not.toHaveBeenCalled()
  })

  it('delivers a Dashboard observation from a consumer to the runtime', async () => {
    renderApplication(ROUTES.products)

    fireEvent.click(await screen.findByRole('button', { name: 'Registrar atualização' }))

    const runtime = createPostHogProductTelemetryProviderMock.mock.results[0]
      ?.value as ReturnType<typeof createPostHogProductTelemetryProvider>
    expect(runtime.recordDashboardObservation).toHaveBeenCalledWith({
      event: 'dashboard_refreshed',
      period: 'last-7-days',
    })
  })

  it('records no visit for an anonymous visitor on a feature destination', async () => {
    getSessionMock.mockResolvedValue(null)
    renderApplication(ROUTES.products)
    expect((await screen.findByRole('heading', { name: 'Produtos' })).textContent).toBe(
      'Produtos',
    )
    await waitFor(() => expect(getSessionMock).toHaveBeenCalled())
    await act(async () => undefined)

    expect(getFeatureVisitMock()).not.toHaveBeenCalled()
  })
})
