import type { Page } from '@playwright/test'

import { billingAccessHeaders } from './billing-module-fixture'
import { accountResponse } from './identity-data-fixtures'
import { ROUTES } from '../../src/constants/routes'

const SESSION_COOKIE = 'balcato.session_token'

export type IdentityModuleFixture = {
  openLandingPage: () => Promise<void>
  mockAnonymousProvider: () => Promise<void>
  mockManagerSession: () => Promise<void>
  mockManagerAccount: () => Promise<void>
  mockSessionUnavailable: () => Promise<void>
  mockSessionWithoutAccount: () => Promise<void>
  mockOperatorSession: () => Promise<void>
  mockOperatorAccount: () => Promise<void>
  mockOperatorSignIn: () => Promise<void>
}

export const IdentityModuleFixture = (page: Page): IdentityModuleFixture => {
  let sessionMode: 'anonymous' | 'manager' | 'operator' = 'anonymous'
  let browserAuthRoutesRegistered = false

  const setSsrAuth = async (status: number, body: unknown) => {
    await page.context().setExtraHTTPHeaders({
      // Default for extra pages and contexts; billingFixture overrides it per page.
      ...billingAccessHeaders(),
      'x-balcato-playwright-auth': encodeURIComponent(JSON.stringify({ status, body })),
    })
  }

  const sessionResponse = () => {
    const isOperator = sessionMode === 'operator'
    const account = accountResponse(
      isOperator
        ? {
            id: 'browser-operator-id',
            name: 'Balcato Operator',
            email: 'operator@example.com',
            profile: 'operator',
          }
        : undefined,
    )

    return {
      ...account,
      session:
        sessionMode === 'anonymous'
          ? null
          : {
              sessionId: `${sessionMode}-session-id`,
              user: { id: account.id, email: account.email },
              createdAt: '2026-01-01T00:00:00.000Z',
              expiresAt: '2099-01-01T00:30:00.000Z',
              absoluteExpiresAt: '2099-01-08T00:00:00.000Z',
            },
    }
  }

  const mockBrowserAuthRoutes = async () => {
    if (browserAuthRoutesRegistered) return
    browserAuthRoutesRegistered = true

    await page.route('**/api/auth/get-session*', async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(sessionResponse()),
        status: 200,
      })
    })
    await page.route('**/auth/session*', async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify(sessionResponse()),
        status: sessionMode === 'anonymous' ? 401 : 200,
      })
    })
  }

  return {
    // The server HTML shows the landing controls before React can answer them.
    async openLandingPage() {
      await page.goto(ROUTES.root)
      await page.waitForFunction(() => {
        const landing = document.querySelector('.landing-page')
        return (
          landing !== null &&
          Object.keys(landing).some((key) => key.startsWith('__reactProps$'))
        )
      })
    },

    async mockAnonymousProvider() {
      if (process.env.BALCATO_RUN_REAL_INTEGRATION === '1') return

      await setSsrAuth(401, { account: null, session: null })
      await mockBrowserAuthRoutes()
      await page.route('**/api/auth/sign-out*', async (route) => {
        sessionMode = 'anonymous'
        await route.fulfill({ status: 204, body: '' })
      })
    },

    async mockManagerSession() {
      sessionMode = 'manager'
      await mockBrowserAuthRoutes()
      await setSsrAuth(200, sessionResponse())
      await page.context().addCookies([
        {
          name: SESSION_COOKIE,
          value: 'browser-manager-session',
          domain: '127.0.0.1',
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'Lax',
        },
      ])
    },

    async mockManagerAccount() {
      sessionMode = 'manager'
      await mockBrowserAuthRoutes()
      await setSsrAuth(200, {
        ...accountResponse(),
        session: {
          sessionId: 'manager-session-id',
          user: { id: 'browser-manager-id', email: 'manager@example.com' },
          createdAt: '2026-01-01T00:00:00.000Z',
          expiresAt: '2099-01-01T00:30:00.000Z',
          absoluteExpiresAt: '2099-01-08T00:00:00.000Z',
        },
      })
    },

    async mockSessionUnavailable() {
      await setSsrAuth(503, { message: 'Identity service unavailable' })
    },

    // The browser keeps a healthy account, so only the route middleware can reject.
    async mockSessionWithoutAccount() {
      sessionMode = 'manager'
      await mockBrowserAuthRoutes()
      await setSsrAuth(200, { session: sessionResponse().session })
    },

    async mockOperatorSession() {
      sessionMode = 'operator'
      await mockBrowserAuthRoutes()
      await setSsrAuth(200, sessionResponse())
      await page.context().addCookies([
        {
          name: SESSION_COOKIE,
          value: 'browser-operator-session',
          domain: '127.0.0.1',
          path: '/',
          httpOnly: true,
          secure: false,
          sameSite: 'Lax',
        },
      ])
    },

    // The in-app login form signs the Operator in without a reload or navigation.
    async mockOperatorSignIn() {
      await page.route('**/api/auth/sign-in/email*', async (route) => {
        sessionMode = 'operator'
        await setSsrAuth(200, sessionResponse())
        await route.fulfill({
          contentType: 'application/json',
          status: 200,
          headers: {
            'set-cookie': `${SESSION_COOKIE}=browser-operator-session; Path=/; HttpOnly; SameSite=Lax`,
          },
          body: JSON.stringify({
            user: { id: 'browser-operator-id', email: 'operator@example.com' },
            session: { id: 'better-auth-operator-session-id' },
          }),
        })
      })
    },

    async mockOperatorAccount() {
      sessionMode = 'operator'
      await mockBrowserAuthRoutes()
      await setSsrAuth(200, {
        ...accountResponse({
          id: 'browser-operator-id',
          name: 'Balcato Operator',
          email: 'operator@example.com',
          profile: 'operator',
        }),
        session: {
          sessionId: 'operator-session-id',
          user: { id: 'browser-operator-id', email: 'operator@example.com' },
          createdAt: '2026-01-01T00:00:00.000Z',
          expiresAt: '2099-01-01T00:30:00.000Z',
          absoluteExpiresAt: '2099-01-08T00:00:00.000Z',
        },
      })
    },
  }
}
