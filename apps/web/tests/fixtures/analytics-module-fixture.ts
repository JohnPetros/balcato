import type { Page } from '@playwright/test'

export const salesAnalyticsJson = () => ({
  period: 'last-30-days',
  selected: {
    timeZone: 'America/Sao_Paulo',
    localStartDate: '2026-08-15',
    localEndDate: '2026-09-13',
    startAt: '2026-08-15T03:00:00.000Z',
    endAt: '2026-09-14T03:00:00.000Z',
  },
  comparison: {
    timeZone: 'America/Sao_Paulo',
    localStartDate: '2026-07-16',
    localEndDate: '2026-08-14',
    startAt: '2026-07-16T03:00:00.000Z',
    endAt: '2026-08-15T03:00:00.000Z',
  },
  updatedAt: '2026-09-13T13:00:00.000Z',
  summary: {
    netSalesCents: 125000,
    validOrders: 42,
    averageTicketCents: 2976,
    comparison: {
      netSales: { absolute: 10000, percentage: 8.7 },
      validOrders: { absolute: 3, percentage: 7.7 },
      averageTicket: { absolute: 120, percentage: 4.2 },
    },
  },
  margin: {
    coveredNetSalesCents: 120000,
    cogsCents: 48000,
    grossMarginCents: 72000,
    grossMarginPercentage: 60,
    coveragePercentage: 96,
    uncoveredNetSalesCents: 5000,
    affectedProducts: [],
  },
  cancellations: { count: 2, valueCents: 4500 },
  evolution: [
    {
      key: '2026-09-13',
      label: '13/09',
      startAt: '2026-09-13T03:00:00.000Z',
      endAt: '2026-09-14T03:00:00.000Z',
      netSalesCents: 125000,
      validOrders: 42,
    },
  ],
  products: { byNetSales: [], byQuantity: [] },
  channels: [
    {
      snapshotId: null,
      name: 'Sem canal',
      currentId: null,
      netSalesCents: 125000,
      sharePercentage: 100,
      validOrders: 42,
      averageTicketCents: 2976,
    },
  ],
})

export const stockAttentionJson = () => ({
  updatedAt: '2026-09-13T13:00:00.000Z',
  items: [
    {
      productId: 'product-1',
      productName: 'Chocolate',
      kind: 'below-ideal',
      severity: 2,
      availableQuantity: 1,
      idealQuantity: 5,
      maximumProducibleQuantity: null,
      destination: 'stock',
    },
  ],
})

/** A ranked, a deleted and affected products with values no event may carry. */
export const linkedSalesAnalyticsJson = () => {
  const analytics = salesAnalyticsJson()
  const ranked = {
    productSnapshotId: 'snapshot-secret',
    name: 'Café secreto',
    currentProductId: 'product-secret',
    netSalesCents: 987654,
    quantity: 7,
    cogsCents: 123456,
    marginPercentage: 60,
    coveragePercentage: 100,
  }

  return {
    ...analytics,
    margin: {
      ...analytics.margin,
      affectedProducts: [
        { name: 'Bolo secreto', currentProductId: 'product-uncovered' },
        { name: 'Torta removida', currentProductId: null },
      ],
    },
    products: {
      byNetSales: [
        ranked,
        {
          ...ranked,
          productSnapshotId: 'snapshot-removed',
          name: 'Item removido',
          currentProductId: null,
        },
      ],
      byQuantity: [ranked],
    },
  }
}

export const coveredSalesAnalyticsJson = () => {
  const analytics = salesAnalyticsJson()

  return {
    ...analytics,
    margin: { ...analytics.margin, coveragePercentage: 100, uncoveredNetSalesCents: 0 },
  }
}

export const emptySalesAnalyticsJson = () => {
  const analytics = coveredSalesAnalyticsJson()

  return {
    ...analytics,
    summary: { ...analytics.summary, netSalesCents: 0, validOrders: 0 },
    margin: { ...analytics.margin, coveragePercentage: 0 },
    channels: [],
  }
}

export const linkedStockAttentionJson = () => {
  const attention = stockAttentionJson()

  return {
    ...attention,
    items: [
      ...attention.items,
      {
        ...attention.items[0],
        productId: 'product-2',
        productName: 'Brigadeiro',
        kind: 'limited-production',
        maximumProducibleQuantity: 3,
        destination: 'recipe',
      },
    ],
  }
}

/** Read on every request, so a test can change what the next one returns. */
export type AnalyticsScenario = {
  isSalesFailing?: boolean
  isStockFailing?: boolean
  salesByPeriod?: Record<string, object>
  sales?: object
  stock?: object
}

const FAILURE_RESPONSE = {
  contentType: 'application/json',
  status: 500,
  body: JSON.stringify({ title: 'Erro', message: 'Falha secreta' }),
}

export async function mockAnalytics(page: Page, scenario: AnalyticsScenario = {}) {
  await page.route('**/analytics/sales?period=*', async (route) => {
    if (scenario.isSalesFailing) return route.fulfill(FAILURE_RESPONSE)
    const period = new URL(route.request().url()).searchParams.get('period') ?? ''
    await route.fulfill({
      contentType: 'application/json',
      status: 200,
      body: JSON.stringify(
        scenario.salesByPeriod?.[period] ?? scenario.sales ?? salesAnalyticsJson(),
      ),
    })
  })
  await page.route('**/analytics/stock-attention', async (route) => {
    if (scenario.isStockFailing) return route.fulfill(FAILURE_RESPONSE)
    await route.fulfill({
      contentType: 'application/json',
      status: 200,
      body: JSON.stringify(scenario.stock ?? stockAttentionJson()),
    })
  })
}
