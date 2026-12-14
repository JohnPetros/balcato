import { z } from 'zod'

const TRUSTED_PROXY_PRESETS = ['loopback', 'linklocal', 'uniquelocal'] as const
const DEFAULT_TRUSTED_PROXIES = 'loopback, linklocal, uniquelocal'

const trustedProxyEntrySchema = z.union(
  [z.enum(TRUSTED_PROXY_PRESETS), z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()],
  {
    error:
      'BALCATO_SERVER_TRUSTED_PROXIES entries must be an IP address, a CIDR range, loopback, linklocal or uniquelocal',
  },
)

const serverEnvObjectSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .default('postgresql://postgres:postgres@127.0.0.1:54322/postgres'),
  DATABASE_LISTENER_URL: z
    .string()
    .optional()
    .transform((value) => (value === '' ? undefined : value))
    .pipe(z.string().url().optional()),
  PORT: z.coerce.number().int().positive().optional(),
  INNGEST_DEV: z.enum(['0', '1']).default('0'),
  INNGEST_BASE_URL: z
    .string()
    .optional()
    .transform((value) => (value === '' ? undefined : value))
    .pipe(z.string().url().optional()),
  INNGEST_EVENT_KEY: z.string().optional(),
  INNGEST_SIGNING_KEY: z.string().optional(),
  BALCATO_SERVER_APP_MODE: z.enum(['dev', 'prod', 'stg', 'test']).default('dev'),
  SENTRY_DSN: z
    .string()
    .optional()
    .transform((value) => (value === '' ? undefined : value))
    .pipe(z.url().optional()),
  BALCATO_RELEASE_SHA: z
    .string()
    .optional()
    .transform((value) => (value === '' ? undefined : value))
    .pipe(
      z
        .string()
        .regex(/^[a-f0-9]{40}$/i)
        .optional(),
    ),
  BALCATO_SERVER_APP_PORT: z.coerce.number().int().positive().default(4444),
  BALCATO_SERVER_TRUSTED_PROXIES: z
    .string()
    .default(DEFAULT_TRUSTED_PROXIES)
    .transform((value) => value.split(',').map((entry) => entry.trim()))
    .pipe(z.array(trustedProxyEntrySchema)),
  BALCATO_PDV_PREVIEW_TOKEN_SECRET: z.string().min(32),
  BALCATO_BILLING_TRIAL_EMAIL_HASH_SECRET: z.string().min(32),
  BETTER_AUTH_SECRET: z.string().min(32),
  ASAAS_API_URL: z.url({ error: 'ASAAS_API_URL must be a valid URL' }),
  ASAAS_API_KEY: z
    .string({ error: 'ASAAS_API_KEY is required' })
    .min(1, 'ASAAS_API_KEY is required'),
  ASAAS_WEBHOOK_TOKEN: z
    .string({ error: 'ASAAS_WEBHOOK_TOKEN is required' })
    .min(32, 'ASAAS_WEBHOOK_TOKEN must have at least 32 characters'),
  BALCATO_SERVER_APP_URL: z.url().default('http://127.0.0.1:4444'),
  BALCATO_WEB_APP_URL: z.string().url().default('http://127.0.0.1:4000'),
  BALCATO_EMAIL_PROVIDER: z.enum(['smtp', 'resend']).default('smtp'),
  SMTP_HOST: z.string().default('127.0.0.1'),
  SMTP_PORT: z.coerce.number().int().positive().default(54325),
  RESEND_API_KEY: z.string().optional(),
  BALCATO_EMAIL_SENDER: z.string().email(),
  BALCATO_TEAM_ALERT_EMAIL: z.string().email().default('balcato.team@gmail.com'),
})

type ServerEnvironment = z.infer<typeof serverEnvObjectSchema>
type EmailProvider = ServerEnvironment['BALCATO_EMAIL_PROVIDER']

const EMAIL_PROVIDERS_BY_MODE: Record<
  ServerEnvironment['BALCATO_SERVER_APP_MODE'],
  readonly EmailProvider[]
> = {
  dev: ['smtp', 'resend'],
  prod: ['resend'],
  stg: ['resend'],
  test: ['smtp'],
} as const

const ASAAS_SANDBOX_API_URL = 'https://api-sandbox.asaas.com/v3'
const ASAAS_PRODUCTION_API_URL = 'https://api.asaas.com/v3'

const ASAAS_API_URLS_BY_MODE: Partial<
  Record<ServerEnvironment['BALCATO_SERVER_APP_MODE'], string>
> = {
  dev: ASAAS_SANDBOX_API_URL,
  stg: ASAAS_SANDBOX_API_URL,
  prod: ASAAS_PRODUCTION_API_URL,
}

function getAllowedEmailProviders(mode: ServerEnvironment['BALCATO_SERVER_APP_MODE']) {
  return EMAIL_PROVIDERS_BY_MODE[mode]
}

function addValidationIssue(context: z.RefinementCtx, path: string[], message: string) {
  context.addIssue({ code: 'custom', path, message })
}

function validateEmailProvider(environment: ServerEnvironment, context: z.RefinementCtx) {
  const allowedProviders = getAllowedEmailProviders(environment.BALCATO_SERVER_APP_MODE)
  if (allowedProviders.includes(environment.BALCATO_EMAIL_PROVIDER)) return

  addValidationIssue(
    context,
    ['BALCATO_EMAIL_PROVIDER'],
    `Email provider must be one of ${allowedProviders.join(' or ')} for this mode`,
  )
}

function isMissingResendApiKey(environment: ServerEnvironment) {
  return environment.BALCATO_EMAIL_PROVIDER === 'resend' && !environment.RESEND_API_KEY
}

function validateResendApiKey(environment: ServerEnvironment, context: z.RefinementCtx) {
  if (!isMissingResendApiKey(environment)) return

  addValidationIssue(
    context,
    ['RESEND_API_KEY'],
    'Resend API key is required when Resend is selected',
  )
}

function validateAsaasApiUrl(environment: ServerEnvironment, context: z.RefinementCtx) {
  const expectedUrl = ASAAS_API_URLS_BY_MODE[environment.BALCATO_SERVER_APP_MODE]
  if (!expectedUrl || environment.ASAAS_API_URL === expectedUrl) return

  addValidationIssue(
    context,
    ['ASAAS_API_URL'],
    `ASAAS_API_URL must be ${expectedUrl} in ${environment.BALCATO_SERVER_APP_MODE} mode`,
  )
}

function validateServerEnvironment(
  environment: ServerEnvironment,
  context: z.RefinementCtx,
) {
  validateEmailProvider(environment, context)
  validateResendApiKey(environment, context)
  validateSentryConfiguration(environment, context)
  validateAsaasApiUrl(environment, context)
}

function validateSentryConfiguration(
  environment: ServerEnvironment,
  context: z.RefinementCtx,
) {
  if (!['stg', 'prod'].includes(environment.BALCATO_SERVER_APP_MODE)) return

  if (environment.BALCATO_SERVER_APP_MODE === 'stg' && !environment.SENTRY_DSN) {
    addValidationIssue(context, ['SENTRY_DSN'], 'Sentry DSN is required in staging')
  }

  if (!environment.BALCATO_RELEASE_SHA) {
    addValidationIssue(
      context,
      ['BALCATO_RELEASE_SHA'],
      'A full Git SHA is required in deployed modes',
    )
  }
}

export const serverEnvSchema = serverEnvObjectSchema.superRefine(
  validateServerEnvironment,
)
