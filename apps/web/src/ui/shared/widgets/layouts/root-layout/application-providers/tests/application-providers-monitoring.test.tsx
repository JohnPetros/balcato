import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import axios, { type AxiosAdapter } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { ApplicationProviders } from '..'

const { browserEnv, sentry } = vi.hoisted(() => ({
  browserEnv: {
    balcatoServerAppUrl: 'https://balcato.test',
    balcatoServerRestUrl: 'https://balcato.test/api/server',
    balcatoWebAppMode: 'stg',
    sentryDsn: 'https://public@o1.ingest.sentry.io/1',
    balcatoReleaseSha: 'a'.repeat(40),
    posthogEnabled: false,
  },
  sentry: { metrics: { distribution: vi.fn() } },
}))

vi.mock('@sentry/tanstackstart-react', () => sentry)

vi.mock('@/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/constants')>()),
  BROWSER_ENV: browserEnv,
}))

vi.mock('@/provision/auth/auth-composition', () => ({
  AUTH_PROVIDER: {
    getSession: vi.fn().mockResolvedValue(null),
    onAuthStateChange: vi.fn(() => () => true),
  },
  AUTH_IDENTITY_SERVICE: { getAccount: vi.fn() },
  resolveInitialAuthRedirect: () => 'none',
}))

const originalAdapter = axios.defaults.adapter
const adapterMock = vi.fn<AxiosAdapter>(async (config) => ({
  data: {},
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
}))

const RequestButton = () => {
  const { restClient } = useRestContext()

  return (
    <button type='button' onClick={() => void restClient.get('/products')}>
      Buscar
    </button>
  )
}

async function requestProducts() {
  const rootRoute = createRootRoute({
    component: () => (
      <ApplicationProviders>
        <RequestButton />
      </ApplicationProviders>
    ),
  })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  render(<RouterProvider router={router} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Buscar' }))
  await waitFor(() => expect(adapterMock).toHaveBeenCalled())
}

describe('ApplicationProviders monitoring', () => {
  beforeEach(() => {
    browserEnv.balcatoWebAppMode = 'stg'
    axios.defaults.adapter = adapterMock
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    axios.defaults.adapter = originalAdapter
  })

  it('reports the duration of a REST request to Sentry in staging', async () => {
    await requestProducts()

    await waitFor(() =>
      expect(sentry.metrics.distribution).toHaveBeenCalledWith(
        'balcato.web.request.duration',
        expect.any(Number),
        {
          unit: 'millisecond',
          attributes: {
            route: 'api.request',
            method: 'GET',
            status_class: '2xx',
            runtime: 'browser',
          },
        },
      ),
    )
  })

  it('reports no REST request to Sentry in production', async () => {
    browserEnv.balcatoWebAppMode = 'prod'

    await requestProducts()
    await Promise.resolve()

    expect(sentry.metrics.distribution).not.toHaveBeenCalled()
  })
})
