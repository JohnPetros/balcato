import { faker } from '@faker-js/faker'

import type { AnalyticsSalesFact } from '#analytics/domain/structures/analytics-sales-fact.ts'

export class AnalyticsSalesFactFaker {
  static fake(overrides: Partial<AnalyticsSalesFact> = {}): AnalyticsSalesFact {
    const lines = overrides.lines ?? [AnalyticsSalesFactFaker.fakeLine()]

    return {
      orderId: faker.string.uuid(),
      registeredAt: new Date('2026-09-13T14:00:00.000Z'),
      status: 'registered',
      canceledAt: null,
      totalCents: lines.reduce((sum, line) => sum + line.allocatedNetSalesCents, 0),
      channel: { snapshotId: null, name: 'Sem canal', currentId: null },
      ...overrides,
      lines,
    }
  }

  static fakeMany(count = 10): AnalyticsSalesFact[] {
    return Array.from({ length: count }, () => AnalyticsSalesFactFaker.fake())
  }

  static fakeLine(
    overrides: Partial<AnalyticsSalesFact['lines'][number]> = {},
  ): AnalyticsSalesFact['lines'][number] {
    const productId = faker.string.uuid()
    const allocatedNetSalesCents = faker.number.int({ min: 1000, max: 5000 })

    return {
      productSnapshotId: productId,
      productName: faker.commerce.productName(),
      currentProductId: productId,
      quantity: faker.number.int({ min: 1, max: 5 }),
      allocatedNetSalesCents,
      cogsCents: faker.number.int({ min: 1, max: allocatedNetSalesCents }),
      ...overrides,
    }
  }
}
