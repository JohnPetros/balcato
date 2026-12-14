import { describe, expect, it } from 'vitest'

import { parseSeedEnv } from '@/shared/database/seed-env'

const STAGING_PASSWORD = 'staging-seed-password'

function issuePaths(environment: NodeJS.ProcessEnv) {
  try {
    parseSeedEnv(environment)
  } catch (error) {
    return (error as { issues: { path: PropertyKey[] }[] }).issues.map(({ path }) =>
      path.join('.'),
    )
  }
  return []
}

describe('Seed env', () => {
  it('should use the development password when none is set in dev', () => {
    expect(parseSeedEnv({ BALCATO_SERVER_APP_MODE: 'dev' })).toEqual({
      BALCATO_SERVER_APP_MODE: 'dev',
      BALCATO_SEED_USER_PASSWORD: '12345678',
    })
  })

  it('should treat an empty password as unset in dev', () => {
    expect(
      parseSeedEnv({ BALCATO_SERVER_APP_MODE: 'dev', BALCATO_SEED_USER_PASSWORD: '' })
        .BALCATO_SEED_USER_PASSWORD,
    ).toBe('12345678')
  })

  it('should use the configured password in dev', () => {
    expect(
      parseSeedEnv({
        BALCATO_SERVER_APP_MODE: 'dev',
        BALCATO_SEED_USER_PASSWORD: STAGING_PASSWORD,
      }).BALCATO_SEED_USER_PASSWORD,
    ).toBe(STAGING_PASSWORD)
  })

  it('should use the configured password in stg', () => {
    expect(
      parseSeedEnv({
        BALCATO_SERVER_APP_MODE: 'stg',
        BALCATO_SEED_USER_PASSWORD: STAGING_PASSWORD,
      }),
    ).toEqual({
      BALCATO_SERVER_APP_MODE: 'stg',
      BALCATO_SEED_USER_PASSWORD: STAGING_PASSWORD,
    })
  })

  it('should require the password in stg', () => {
    expect(issuePaths({ BALCATO_SERVER_APP_MODE: 'stg' })).toEqual([
      'BALCATO_SEED_USER_PASSWORD',
    ])
    expect(
      issuePaths({ BALCATO_SERVER_APP_MODE: 'stg', BALCATO_SEED_USER_PASSWORD: '' }),
    ).toEqual(['BALCATO_SEED_USER_PASSWORD'])
  })

  it('should reject the public development password in stg', () => {
    expect(
      issuePaths({
        BALCATO_SERVER_APP_MODE: 'stg',
        BALCATO_SEED_USER_PASSWORD: '12345678',
      }),
    ).toEqual(['BALCATO_SEED_USER_PASSWORD'])
  })

  it('should reject a password outside the account password length', () => {
    expect(
      issuePaths({ BALCATO_SERVER_APP_MODE: 'dev', BALCATO_SEED_USER_PASSWORD: 'short' }),
    ).toEqual(['BALCATO_SEED_USER_PASSWORD'])
    expect(
      issuePaths({
        BALCATO_SERVER_APP_MODE: 'stg',
        BALCATO_SEED_USER_PASSWORD: 'x'.repeat(65),
      }),
    ).toEqual(['BALCATO_SEED_USER_PASSWORD'])
  })

  it('should refuse any mode other than dev and stg', () => {
    expect(
      issuePaths({
        BALCATO_SERVER_APP_MODE: 'prod',
        BALCATO_SEED_USER_PASSWORD: STAGING_PASSWORD,
      }),
    ).toEqual(['BALCATO_SERVER_APP_MODE'])
  })
})
