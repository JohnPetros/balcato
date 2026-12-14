import { z } from 'zod'

import { passwordSchema } from '../identity/password-schema.ts'

// Public in the repository, so it may only ever seed a local development database.
const DEVELOPMENT_SEED_USER_PASSWORD = '12345678'

export const seedEnvSchema = z
  .object({
    BALCATO_SERVER_APP_MODE: z.enum(['dev', 'stg']),
    BALCATO_SEED_USER_PASSWORD: z.preprocess(
      (value) => (value === '' ? undefined : value),
      passwordSchema.optional(),
    ),
  })
  .superRefine((env, context) => {
    if (env.BALCATO_SERVER_APP_MODE !== 'stg') return

    if (!env.BALCATO_SEED_USER_PASSWORD) {
      context.addIssue({
        code: 'custom',
        path: ['BALCATO_SEED_USER_PASSWORD'],
        message: 'BALCATO_SEED_USER_PASSWORD is required in stg',
      })
      return
    }

    if (env.BALCATO_SEED_USER_PASSWORD === DEVELOPMENT_SEED_USER_PASSWORD) {
      context.addIssue({
        code: 'custom',
        path: ['BALCATO_SEED_USER_PASSWORD'],
        message:
          'BALCATO_SEED_USER_PASSWORD must not be the public development password in stg',
      })
    }
  })
  .transform(({ BALCATO_SEED_USER_PASSWORD, ...env }) => ({
    ...env,
    BALCATO_SEED_USER_PASSWORD:
      BALCATO_SEED_USER_PASSWORD ?? DEVELOPMENT_SEED_USER_PASSWORD,
  }))
