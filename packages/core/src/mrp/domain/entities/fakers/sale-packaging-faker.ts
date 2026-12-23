import { faker } from '@faker-js/faker'

import type { SalePackaging } from '#mrp/domain/entities/sale-packaging.ts'

export class SalePackagingFaker {
  static fake(overrides: Partial<SalePackaging> = {}): SalePackaging {
    return {
      id: faker.string.uuid(),
      establishmentId: faker.string.uuid(),
      productId: faker.string.uuid(),
      name: 'Unidade',
      quantity: 1,
      price: 10,
      isActive: true,
      position: 0,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      ...overrides,
    }
  }

  static fakeMany(count = 10): SalePackaging[] {
    return Array.from({ length: count }, () => SalePackagingFaker.fake())
  }
}
