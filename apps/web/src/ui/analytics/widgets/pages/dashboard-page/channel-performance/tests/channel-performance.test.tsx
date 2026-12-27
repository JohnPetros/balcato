import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ROUTES } from '@/constants/routes'
import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'
import { ChannelPerformance } from '..'

vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, route, params: _params, search, ...props }: AnchorProps) => (
    <a
      href={search ? `${ROUTES[route]}?${JSON.stringify(search)}` : ROUTES[route]}
      {...props}
    >
      {children}
    </a>
  ),
}))

type Channel = SalesAnalytics['channels'][number]

function createChannel(overrides: Partial<Channel> = {}): Channel {
  return {
    snapshotId: 'channel-snapshot-1',
    name: 'Balcão',
    currentId: 'channel-1',
    netSalesCents: 829_050,
    sharePercentage: 45,
    validOrders: 156,
    averageTicketCents: 5_314,
    ...overrides,
  }
}

function createAnalytics(channels: SalesAnalytics['channels']): SalesAnalytics {
  const interval = {
    localStartDate: '2026-08-14',
    localEndDate: '2026-09-12',
    startAt: new Date('2026-08-14T03:00:00.000Z'),
    endAt: new Date('2026-09-13T03:00:00.000Z'),
    timeZone: 'America/Sao_Paulo',
  }

  return {
    period: 'last-30-days',
    selected: interval,
    comparison: interval,
    updatedAt: new Date('2026-09-13T13:00:00.000Z'),
    summary: {
      netSalesCents: 0,
      validOrders: 0,
      averageTicketCents: null,
      comparison: {
        netSales: { absolute: 0, percentage: null },
        validOrders: { absolute: 0, percentage: null },
        averageTicket: { absolute: 0, percentage: null },
      },
    },
    margin: {
      coveredNetSalesCents: 0,
      cogsCents: 0,
      grossMarginCents: null,
      grossMarginPercentage: null,
      comparison: null,
      coveragePercentage: 0,
      uncoveredNetSalesCents: 0,
      affectedProducts: [],
    },
    cancellations: { count: 0, valueCents: 0 },
    evolution: [],
    products: { byNetSales: [], byQuantity: [] },
    channels,
  }
}

function renderChannels(...channels: Channel[]) {
  render(
    <ChannelPerformance analytics={createAnalytics(channels)} onDrillDown={vi.fn()} />,
  )
}

describe('ChannelPerformance', () => {
  afterEach(() => cleanup())

  it('links the name of each existing channel to the unfiltered sales channel page', () => {
    renderChannels(
      createChannel(),
      createChannel({ snapshotId: 'channel-snapshot-2', name: 'iFood' }),
    )

    expect(screen.getByRole('link', { name: 'Balcão' }).getAttribute('href')).toBe(
      ROUTES.salesChannels,
    )
    expect(screen.getByRole('link', { name: 'iFood' }).getAttribute('href')).toBe(
      ROUTES.salesChannels,
    )
  })

  it('keeps deleted channels and sales without a channel readable as plain text', () => {
    renderChannels(
      createChannel({
        name: 'Delivery próprio',
        currentId: null,
        netSalesCents: 276_000,
        sharePercentage: 15,
        validOrders: 50,
        averageTicketCents: 5_520,
      }),
      createChannel({
        snapshotId: null,
        name: 'Sem canal',
        currentId: null,
        netSalesCents: 166_000,
        sharePercentage: 9,
        validOrders: 47,
        averageTicketCents: 3_532,
      }),
    )

    const [deletedChannel, noChannel] = screen.getAllByRole('listitem')

    expect(within(deletedChannel).getByText('Delivery próprio')).toBeDefined()
    expect(within(deletedChannel).getByText('R$ 2.760,00 · 15%')).toBeDefined()
    expect(within(deletedChannel).getByText('50 pedidos · ticket R$ 55,20')).toBeDefined()
    expect(within(deletedChannel).queryByRole('link')).toBeNull()
    expect(within(noChannel).getByText('Sem canal')).toBeDefined()
    expect(within(noChannel).getByText('R$ 1.660,00 · 9%')).toBeDefined()
    expect(within(noChannel).getByText('47 pedidos · ticket R$ 35,32')).toBeDefined()
    expect(within(noChannel).queryByRole('link')).toBeNull()
  })

  it('shows the channel amounts in reais from the values in cents', () => {
    renderChannels(createChannel())

    expect(screen.getByText('R$ 8.290,50 · 45%')).toBeDefined()
    expect(screen.getByText('156 pedidos · ticket R$ 53,14')).toBeDefined()
  })

  it('counts a single order in the singular', () => {
    renderChannels(createChannel({ validOrders: 1 }))

    expect(screen.getByText('1 pedido · ticket R$ 53,14')).toBeDefined()
  })

  it('keeps the whole long unbroken name as the accessible name of the link', () => {
    const name = 'Delivery'.repeat(15)

    renderChannels(createChannel({ name }))

    expect(name).toHaveLength(120)
    expect(screen.getByRole('link', { name })).toBeDefined()
  })
  it('reports the sales channels link and keeps its destination', () => {
    const onDrillDownMock = vi.fn()
    render(
      <ChannelPerformance
        analytics={createAnalytics([])}
        onDrillDown={onDrillDownMock}
      />,
    )

    const link = screen.getByRole('link', { name: 'Ver canais de venda' })
    fireEvent.click(link)

    expect(link.getAttribute('href')).toBe(ROUTES.salesChannels)
    expect(onDrillDownMock.mock.calls).toEqual([
      [{ section: 'sales_channels', destination: 'sales_channels' }],
    ])
  })
})
