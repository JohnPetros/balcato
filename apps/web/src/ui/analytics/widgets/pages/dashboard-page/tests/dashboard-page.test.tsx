import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'

import { DashboardPage } from '../index'
import { useDashboardPage } from '../use-dashboard-page'

vi.mock('../use-dashboard-page', () => ({ useDashboardPage: vi.fn() }))
vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, params, route, search: _search, ...props }: AnchorProps) => (
    <a href={`#${route}/${params?.productId ?? ''}`} {...props}>
      {children}
    </a>
  ),
}))

const useDashboardPageMock = vi.mocked(useDashboardPage)

const INTERVAL = { localStartDate: '2026-09-01', localEndDate: '2026-09-30' }
const CHANGE = { absolute: 0, percentage: 0 }
const SALES_DATA = {
  period: 'last-30-days',
  selected: INTERVAL,
  comparison: INTERVAL,
  updatedAt: new Date('2026-09-30T13:00:00.000Z'),
  summary: {
    netSalesCents: 1000,
    validOrders: 1,
    averageTicketCents: 1000,
    comparison: { netSales: CHANGE, validOrders: CHANGE, averageTicket: CHANGE },
  },
  margin: {
    coveredNetSalesCents: 1000,
    cogsCents: 400,
    grossMarginCents: 600,
    grossMarginPercentage: 60,
    coveragePercentage: 90,
    uncoveredNetSalesCents: 100,
    affectedProducts: [{ name: 'Bolo', currentProductId: 'product-3' }],
  },
  cancellations: { count: 0, valueCents: 0 },
  evolution: [],
  products: {
    byNetSales: [
      {
        productSnapshotId: 'snapshot-1',
        name: 'Café',
        currentProductId: 'product-1',
        netSalesCents: 1000,
        quantity: 1,
        cogsCents: 400,
        marginPercentage: 60,
        coveragePercentage: 100,
      },
    ],
    byQuantity: [],
  },
  channels: [],
} as unknown as NonNullable<ReturnType<typeof useDashboardPage>['sales']['data']>
const STOCK_DATA = {
  updatedAt: new Date('2026-09-30T13:00:00.000Z'),
  items: [
    {
      productId: 'product-2',
      productName: 'Leite',
      kind: 'below-ideal',
      severity: 2,
      availableQuantity: 1,
      idealQuantity: 5,
      maximumProducibleQuantity: null,
      destination: 'stock',
    },
  ],
} as unknown as NonNullable<ReturnType<typeof useDashboardPage>['stock']['data']>

describe('DashboardPage', () => {
  afterEach(cleanup)

  beforeEach(() => {
    useDashboardPageMock.mockReturnValue({
      period: 'last-30-days',
      setPeriod: vi.fn(),
      refresh: vi.fn(),
      isRefreshing: false,
      coverageOpen: false,
      handleCoverageOpenChange: vi.fn(),
      handleDrillDown: vi.fn(),
      sales: {
        data: undefined,
        error: null,
        isLoading: true,
        isRefreshing: false,
        isStale: false,
        lastResponseAt: 0,
        refetch: vi.fn(),
      },
      stock: {
        data: undefined,
        error: null,
        isLoading: true,
        isRefreshing: false,
        isStale: false,
        lastResponseAt: 0,
        refetch: vi.fn(),
      },
    })
  })

  it('renders independent loading status messages', () => {
    render(<DashboardPage />)
    expect(screen.getByRole('status', { name: 'Carregando vendas' })).toBeTruthy()
    expect(screen.getByRole('status', { name: 'Carregando estoque' })).toBeTruthy()
    expect(
      screen.getByRole('status', { name: 'Carregando vendas' }).getAttribute('aria-busy'),
    ).toBe('true')
    expect(
      screen
        .getByRole('status', { name: 'Carregando estoque' })
        .getAttribute('aria-busy'),
    ).toBe('true')
    expect(document.querySelectorAll('section[aria-hidden="true"]').length).toBe(3)
  })

  it('passes the drill-down handler to the four analysis sections', () => {
    const handleDrillDown = vi.fn()
    const page = { ...useDashboardPageMock(), handleDrillDown }
    const loaded = {
      ...page,
      sales: { ...page.sales, isLoading: false, data: SALES_DATA },
      stock: { ...page.stock, isLoading: false, data: STOCK_DATA },
    }
    useDashboardPageMock.mockReturnValue(loaded)
    const { rerender } = render(<DashboardPage />)

    for (const name of ['Café', 'Leite', 'Ver canais de venda']) {
      fireEvent.click(screen.getByRole('link', { name }))
    }
    useDashboardPageMock.mockReturnValue({ ...loaded, coverageOpen: true })
    rerender(<DashboardPage />)
    fireEvent.click(screen.getByRole('link', { name: 'Bolo' }))

    expect(handleDrillDown.mock.calls.map(([{ section }]) => section).sort()).toEqual([
      'cost_coverage',
      'product_ranking',
      'sales_channels',
      'stock_attention',
    ])
  })

  it('retries a section without starting a manual refresh', () => {
    const page = useDashboardPageMock()
    const salesRefetch = vi.fn()
    const stockRefetch = vi.fn()
    const sales = { ...page.sales, isLoading: false, refetch: salesRefetch }
    const stock = { ...page.stock, isLoading: false, refetch: stockRefetch }
    const error = new Error('Falha')
    const clickRetries = () => {
      for (const button of screen.getAllByRole('button', {
        name: 'Tentar novamente',
      })) {
        fireEvent.click(button)
      }
    }
    useDashboardPageMock.mockReturnValue({
      ...page,
      sales: { ...sales, error },
      stock: { ...stock, error },
    })
    const { rerender } = render(<DashboardPage />)

    clickRetries()
    useDashboardPageMock.mockReturnValue({
      ...page,
      sales: { ...sales, error, data: SALES_DATA, isStale: true },
      stock: { ...stock, error, data: STOCK_DATA, isStale: true },
    })
    rerender(<DashboardPage />)
    clickRetries()

    expect(salesRefetch).toHaveBeenCalledTimes(2)
    expect(stockRefetch).toHaveBeenCalledTimes(2)
    expect(page.refresh).not.toHaveBeenCalled()
  })
})
