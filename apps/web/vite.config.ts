import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { sentryTanstackStart } from '@sentry/tanstackstart-react/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { browserEnvSchema } from '../../packages/validation/src/environment/browser-env-schema.ts'

const config = defineConfig(({ command, mode }) => {
  const environment = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const serverAppUrl = environment.BALCATO_SERVER_APP_URL?.replace(/\/$/, '')
  const webAppMode =
    environment.VITE_BALCATO_WEB_APP_MODE ?? (mode === 'test' ? 'test' : 'dev')
  // Only staging reports to Sentry; production builds skip the source-map upload.
  const isSentryBuild = webAppMode === 'stg'
  const releaseSha = environment.VITE_BALCATO_RELEASE_SHA

  const browserEnvironment = browserEnvSchema.safeParse({
    balcatoServerAppUrl:
      environment.VITE_BALCATO_SERVER_APP_URL ?? 'http://localhost:4444',
    balcatoServerApiPrefix: environment.VITE_BALCATO_SERVER_API_PREFIX ?? '',
    balcatoWebAppMode: webAppMode,
    sentryDsn: environment.VITE_SENTRY_DSN,
    balcatoReleaseSha: releaseSha,
    posthogEnabled: environment.VITE_POSTHOG_ENABLED,
    posthogProjectToken: environment.VITE_POSTHOG_PROJECT_TOKEN,
    posthogApiHost: environment.VITE_POSTHOG_API_HOST,
  })

  if (!browserEnvironment.success) {
    const relevantIssues = browserEnvironment.error.issues.filter(
      ({ path }) => path[0] !== 'sentryDsn' && path[0] !== 'balcatoReleaseSha',
    )
    if (relevantIssues.length > 0) {
      const settingNames = new Set(
        relevantIssues.map(({ path }) => viteSettingName(path[0])),
      )
      throw new Error(
        `Invalid browser build configuration: ${[...settingNames].join(', ')}.`,
      )
    }
  }

  if (isSentryBuild) {
    const missingSettings = [
      ['VITE_SENTRY_DSN', environment.VITE_SENTRY_DSN],
      ['VITE_BALCATO_RELEASE_SHA', releaseSha],
      ['SENTRY_ORG', environment.SENTRY_ORG],
      ['SENTRY_PROJECT', environment.SENTRY_PROJECT],
      ['SENTRY_AUTH_TOKEN', environment.SENTRY_AUTH_TOKEN],
    ].filter(([, value]) => !value)

    if (missingSettings.length > 0) {
      throw new Error(
        `Staging Sentry builds require ${missingSettings.map(([name]) => name).join(', ')}.`,
      )
    }

    if (!isValidSentryDsn(environment.VITE_SENTRY_DSN)) {
      throw new Error(
        'VITE_SENTRY_DSN must be a valid HTTPS Sentry DSN in staging builds.',
      )
    }

    if (!/^[a-f0-9]{40}$/i.test(releaseSha ?? '')) {
      throw new Error(
        'VITE_BALCATO_RELEASE_SHA must be a full Git commit SHA in staging builds.',
      )
    }
  }

  return {
    resolve: { tsconfigPaths: true },
    server: {
      watch: { ignored: ['**/.playwright-cli/**'] },
    },
    plugins: [
      ...(command === 'serve' && environment.BALCATO_PLAYWRIGHT_ANALYTICS_FIXTURE === '1'
        ? [analyticsConsumerFixturePlugin()]
        : []),
      devtools({
        consolePiping: {
          enabled: environment.BALCATO_PLAYWRIGHT_MOCK_SSR_AUTH !== '1',
        },
      }),
      tailwindcss(),
      tanstackStart(),
      ...(command === 'build' && isSentryBuild
        ? [
            sentryTanstackStart({
              org: environment.SENTRY_ORG,
              project: environment.SENTRY_PROJECT,
              authToken: environment.SENTRY_AUTH_TOKEN,
              release: { name: releaseSha },
              sourcemaps: { filesToDeleteAfterUpload: ['**/*.map'] },
              errorHandler: (error) => {
                throw error
              },
              telemetry: false,
            }),
          ]
        : []),
      ...(command === 'build' && mode !== 'test'
        ? [
            nitro({
              sourcemap: isSentryBuild,
              // Sentry stays unbundled, and tracing copies it into `.output`, which
              // is all the production image ships.
              traceDeps: ['@sentry/tanstackstart-react'],
              ...(serverAppUrl
                ? {
                    routeRules: {
                      '/api/auth/**': { proxy: `${serverAppUrl}/api/auth/**` },
                      '/api/server/**': { proxy: `${serverAppUrl}/**` },
                    },
                  }
                : {}),
            }),
          ]
        : []),
      viteReact(),
    ],
  }
})

export default config

function analyticsConsumerFixturePlugin() {
  const rootBodyPath =
    '/src/ui/shared/widgets/layouts/root-layout/root-document/root-body/index.tsx'
  const fixtureImport =
    "import { AnalyticsConsumerFixture } from '../../../../../../../../tests/fixtures/analytics-consumer-fixture'"

  return {
    name: 'balcato-playwright-analytics-consumer-fixture',
    enforce: 'pre' as const,
    transform(source: string, id: string) {
      if (!id.split('?')[0]?.endsWith(rootBodyPath)) return undefined

      const withFixtureImport = source.replace(
        "import { Toaster } from 'sonner'",
        `import { Toaster } from 'sonner'\n${fixtureImport}`,
      )
      const withFixtureConsumer = withFixtureImport.replace(
        '<Toaster',
        '<AnalyticsConsumerFixture />\n      <Toaster',
      )

      if (!withFixtureImport.includes('AnalyticsConsumerFixture')) {
        throw new Error('The opt-in analytics test consumer import could not be added.')
      }
      if (!withFixtureConsumer.includes('<AnalyticsConsumerFixture />')) {
        throw new Error('The opt-in analytics test consumer could not be mounted.')
      }
      return { code: withFixtureConsumer, map: null }
    },
  }
}

function isValidSentryDsn(value: string | undefined): boolean {
  if (!value) return false

  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      Boolean(url.username) &&
      !url.password &&
      url.pathname.length > 1 &&
      !url.search &&
      !url.hash
    )
  } catch {
    return false
  }
}

function viteSettingName(path: PropertyKey | undefined): string {
  switch (path) {
    case 'balcatoServerAppUrl':
      return 'VITE_BALCATO_SERVER_APP_URL'
    case 'balcatoServerApiPrefix':
      return 'VITE_BALCATO_SERVER_API_PREFIX'
    case 'balcatoWebAppMode':
      return 'VITE_BALCATO_WEB_APP_MODE'
    case 'posthogEnabled':
      return 'VITE_POSTHOG_ENABLED'
    case 'posthogProjectToken':
      return 'VITE_POSTHOG_PROJECT_TOKEN'
    case 'posthogApiHost':
      return 'VITE_POSTHOG_API_HOST'
    default:
      return 'browser build settings'
  }
}
