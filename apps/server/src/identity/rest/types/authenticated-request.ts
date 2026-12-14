import type { Account } from '@balcato/core/identity/domain/entities'
import type { AuthSession } from '@balcato/core/identity/domain/structures'
import type { Request } from 'express'

export type AuthenticatedRequest = Request & {
  account: Account
  authSession: AuthSession
  revalidateAuthSession?: () => Promise<boolean>
}
