import { faker } from '@faker-js/faker'

import type { AnalyticsReconciliationFailure } from '#analytics/domain/entities/analytics-reconciliation-failure.ts'
import { AnalyticsReconciliationFailureKind } from '#analytics/domain/structures/analytics-reconciliation-failure-kind.ts'

export class AnalyticsReconciliationFailureFaker {
  static fake(
    overrides: Partial<AnalyticsReconciliationFailure> = {},
  ): AnalyticsReconciliationFailure {
    return {
      id: faker.string.uuid(),
      establishmentId: faker.string.uuid(),
      period: 'today',
      localDate: '2026-09-13',
      periodStartAt: new Date('2026-09-13T03:00:00.000Z'),
      periodEndAt: new Date('2026-09-14T03:00:00.000Z'),
      kind: AnalyticsReconciliationFailureKind.Summary,
      expectedNetSalesCents: 2000,
      actualNetSalesCents: 1000,
      expectedValidOrders: 2,
      actualValidOrders: 1,
      occurrences: 1,
      firstDetectedAt: new Date('2026-09-13T12:00:00.000Z'),
      lastDetectedAt: new Date('2026-09-13T12:00:00.000Z'),
      ...overrides,
    }
  }

  static fakeMany(count = 10): AnalyticsReconciliationFailure[] {
    return Array.from({ length: count }, () => AnalyticsReconciliationFailureFaker.fake())
  }
}
