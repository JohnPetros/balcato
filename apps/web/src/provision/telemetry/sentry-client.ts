import * as Sentry from '@sentry/tanstackstart-react'

/**
 * Production never reports to Sentry. Both conditions are build constants, so the
 * production browser bundle leaves the SDK out; every other build keeps it.
 */
export const SENTRY_CLIENT: typeof Sentry | null =
  !import.meta.env.SSR && import.meta.env.VITE_BALCATO_WEB_APP_MODE === 'prod'
    ? null
    : Sentry

export type SentryClient = typeof SENTRY_CLIENT
