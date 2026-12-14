import type { UserRegistrationAttempt } from '@balcato/core/identity/domain/entities'

import type { DrizzleUserRegistrationAttempt } from '@/identity/database/drizzle/types/entities'

export class DrizzleUserRegistrationAttemptMapper {
  static toDomain(record: DrizzleUserRegistrationAttempt): UserRegistrationAttempt {
    return {
      id: record.id,
      userId: record.userId,
      establishmentId: record.establishmentId,
      name: record.name,
      email: record.email,
      profile: record.profile,
      type: record.type,
      status: record.status,
      tokenHash: record.tokenHash,
      confirmationTokenHash: record.confirmationTokenHash ?? undefined,
      supersededProviderSubject: record.supersededProviderSubject ?? undefined,
      cleanupClaimToken: record.cleanupClaimToken ?? undefined,
      cleanupClaimedAt: record.cleanupClaimedAt ?? undefined,
      revision: record.revision,
      operation: record.operation ?? undefined,
      operationToken: record.operationToken ?? undefined,
      operationClaimedAt: record.operationClaimedAt ?? undefined,
      pendingEmail: record.pendingEmail ?? undefined,
      pendingTokenHash: record.pendingTokenHash ?? undefined,
      pendingExpiresAt: record.pendingExpiresAt ?? undefined,
      expiresAt: record.expiresAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }
  }
}
