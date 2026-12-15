import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { browserEnv, sentry } = vi.hoisted(() => {
  const scope = { setLevel: vi.fn(), setTag: vi.fn() }
  return {
    browserEnv: {
      balcatoServerAppUrl: 'https://balcato.test',
      balcatoServerRestUrl: 'https://balcato.test/api/server',
      balcatoWebAppMode: 'stg',
      sentryDsn: 'https://public@o1.ingest.sentry.io/1' as string | undefined,
      balcatoReleaseSha: 'a'.repeat(40),
    },
    sentry: {
      withScope: vi.fn((callback: (value: typeof scope) => void) => callback(scope)),
      captureMessage: vi.fn(),
      metrics: { distribution: vi.fn() },
    },
  }
})

vi.mock('@sentry/tanstackstart-react', () => sentry)

vi.mock('@/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/constants')>()),
  BROWSER_ENV: browserEnv,
}))

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({ handler: <Handler>(handler: Handler) => handler }),
}))

vi.mock('@tanstack/react-start/server', () => ({
  getRequestHeader: (name: string) =>
    name === 'cookie' ? 'balcato.session_token=session-token' : undefined,
  setResponseHeader: vi.fn(),
}))

import { AuthRouteUnavailableError } from '../auth-route-unavailable-error'
import { requireAuthMiddleware } from '../require-auth-middleware'

const location = { pathname: '/dashboard', searchStr: '' }

describe('requireAuthMiddleware', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    browserEnv.balcatoWebAppMode = 'stg'
    browserEnv.sentryDsn = 'https://public@o1.ingest.sentry.io/1'
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')))
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('reports an unavailable auth session to Sentry in staging', async () => {
    await expect(requireAuthMiddleware({ location })).rejects.toBeInstanceOf(
      AuthRouteUnavailableError,
    )

    expect(sentry.captureMessage).toHaveBeenCalledWith(
      'web.warning.auth.session.TypeError',
    )
  })

  it('does not report to Sentry in production, even with a DSN configured', async () => {
    browserEnv.balcatoWebAppMode = 'prod'

    await expect(requireAuthMiddleware({ location })).rejects.toBeInstanceOf(
      AuthRouteUnavailableError,
    )

    expect(sentry.captureMessage).not.toHaveBeenCalled()
  })

  it('does not report to Sentry in staging without a DSN', async () => {
    browserEnv.sentryDsn = undefined

    await expect(requireAuthMiddleware({ location })).rejects.toBeInstanceOf(
      AuthRouteUnavailableError,
    )

    expect(sentry.captureMessage).not.toHaveBeenCalled()
  })

  it('never reaches the Sentry SDK from the production browser bundle', async () => {
    vi.stubEnv('SSR', false)
    vi.stubEnv('VITE_BALCATO_WEB_APP_MODE', 'prod')
    vi.resetModules()
    const productionMiddleware = await import('../require-auth-middleware')
    const productionError = await import('../auth-route-unavailable-error')

    await expect(
      productionMiddleware.requireAuthMiddleware({ location }),
    ).rejects.toBeInstanceOf(productionError.AuthRouteUnavailableError)

    expect(sentry.captureMessage).not.toHaveBeenCalled()
  })
})
