import { faker } from '@faker-js/faker'
import type { FiscalEarlyAccessRequest } from '#billing/domain/entities/fiscal-early-access-request.ts'
import { FiscalMonthlySalesRange } from '#billing/domain/structures/fiscal-monthly-sales-range.ts'
import { FiscalNfceIssuance } from '#billing/domain/structures/fiscal-nfce-issuance.ts'
import { SubscriptionStatus } from '#billing/domain/structures/subscription-status.ts'

export class FiscalEarlyAccessRequestFaker {
  static fake(
    overrides: Partial<FiscalEarlyAccessRequest> = {},
  ): FiscalEarlyAccessRequest {
    return {
      id: faker.string.uuid(),
      establishmentId: faker.string.uuid(),
      requestedByUserId: faker.string.uuid(),
      requestedByName: faker.person.fullName(),
      nfceIssuance: FiscalNfceIssuance.Manual,
      monthlySalesRange: FiscalMonthlySalesRange.UpTo500,
      accessStatus: SubscriptionStatus.Trial,
      requestedAt: new Date('2026-06-20T17:32:00.000Z'),
      createdAt: new Date('2026-06-20T17:32:00.000Z'),
      updatedAt: new Date('2026-06-20T17:32:00.000Z'),
      ...overrides,
    }
  }

  static fakeMany(count = 10): FiscalEarlyAccessRequest[] {
    return Array.from({ length: count }, () => FiscalEarlyAccessRequestFaker.fake())
  }
}
