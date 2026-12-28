import type { Page } from '@playwright/test'

const PRODUCTS_JSON = [
  {
    productSnapshotId: 'product-1',
    name: 'Milk-shake Morango',
    currentProductId: 'product-1',
    netSalesCents: 15625,
    quantity: 8,
    cogsCents: 4250,
    marginPercentage: 60,
    coveragePercentage: 68,
  },
]

type SalesChannelRowJson = {
  snapshotId: string | null
  name: string
  currentId: string | null
  netSalesCents: number
  sharePercentage: number
  validOrders: number
  averageTicketCents: number
}

export const LONG_CHANNEL_NAME = 'Delivery'.repeat(15)

export function salesChannelRowsJson(): SalesChannelRowJson[] {
  return [
    {
      snapshotId: 'channel-snapshot-long',
      name: LONG_CHANNEL_NAME,
      currentId: 'channel-long',
      netSalesCents: 50000,
      sharePercentage: 40,
      validOrders: 17,
      averageTicketCents: 2941,
    },
    {
      snapshotId: 'channel-snapshot-counter',
      name: 'Balcão',
      currentId: 'channel-counter',
      netSalesCents: 40000,
      sharePercentage: 32,
      validOrders: 13,
      averageTicketCents: 3077,
    },
    {
      snapshotId: 'channel-snapshot-deleted',
      name: 'Delivery próprio',
      currentId: null,
      netSalesCents: 25000,
      sharePercentage: 20,
      validOrders: 8,
      averageTicketCents: 3125,
    },
    {
      snapshotId: null,
      name: 'Sem canal',
      currentId: null,
      netSalesCents: 10000,
      sharePercentage: 8,
      validOrders: 4,
      averageTicketCents: 2500,
    },
  ]
}

export function salesAnalyticsJson() {
  return {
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
      comparison: { absolute: 6000, percentage: 9.1 },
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
    products: { byNetSales: PRODUCTS_JSON, byQuantity: PRODUCTS_JSON },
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
  }
}

export function stockAttentionJson() {
  return {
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
  }
}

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

export type AnalyticsReply = { status: number; body: unknown }

export type AnalyticsMockOptions = {
  sales?: (period: string) => AnalyticsReply | Promise<AnalyticsReply>
  stock?: () => AnalyticsReply | Promise<AnalyticsReply>
}

export function analyticsReply(body: unknown): AnalyticsReply {
  return { status: 200, body }
}

export function analyticsFailure(): AnalyticsReply {
  return { status: 500, body: { title: 'Erro', message: 'Indisponível' } }
}

export function holdAnalyticsReply() {
  let release: (reply: AnalyticsReply) => void = () => undefined
  const reply = new Promise<AnalyticsReply>((resolve) => {
    release = resolve
  })

  return { reply, release }
}

export async function mockAnalytics(page: Page, options: AnalyticsMockOptions = {}) {
  const {
    sales = () => analyticsReply(salesAnalyticsJson()),
    stock = () => analyticsReply(stockAttentionJson()),
  } = options

  await page.route('**/analytics/sales?period=*', async (route) => {
    const period = new URL(route.request().url()).searchParams.get('period') ?? ''
    const reply = await sales(period)
    await route.fulfill({
      contentType: 'application/json',
      status: reply.status,
      body: JSON.stringify(reply.body),
    })
  })
  await page.route('**/analytics/stock-attention', async (route) => {
    const reply = await stock()
    await route.fulfill({
      contentType: 'application/json',
      status: reply.status,
      body: JSON.stringify(reply.body),
    })
  })
}

export const AnalyticsModuleFixture = (page: Page) => ({
  longChannelName: LONG_CHANNEL_NAME,
  salesAnalyticsJson,
  salesChannelRowsJson,
  stockAttentionJson,
  linkedSalesAnalyticsJson,
  coveredSalesAnalyticsJson,
  emptySalesAnalyticsJson,
  linkedStockAttentionJson,
  reply: analyticsReply,
  failure: analyticsFailure,
  holdReply: holdAnalyticsReply,
  mock: (options?: AnalyticsMockOptions) => mockAnalytics(page, options),
})

export type AnalyticsModuleFixture = ReturnType<typeof AnalyticsModuleFixture>
