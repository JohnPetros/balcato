import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'

import { useEstablishmentSettingsQuery } from '@/ui/identity/hooks/use-establishment-settings-query'
import { ROUTES } from '@/constants/routes'
import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'

import { DashboardPage } from '../index'
import { useDashboardPage } from '../use-dashboard-page'

vi.mock('../use-dashboard-page', () => ({ useDashboardPage: vi.fn() }))
vi.mock('@/ui/identity/hooks/use-establishment-settings-query', () => ({
  useEstablishmentSettingsQuery: vi.fn(),
}))
vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, params, route, search: _search, ...props }: AnchorProps) => (
    <a href={ROUTES[route].replace('$productId', params?.productId ?? '')} {...props}>
      {children}
    </a>
  ),
}))

const useDashboardPageMock = vi.mocked(useDashboardPage)
const useEstablishmentSettingsQueryMock = vi.mocked(useEstablishmentSettingsQuery)

function createSales(updatedAt: Date) {
  const change = { absolute: 0, percentage: null }

  return {
    updatedAt,
    selected: {
      timeZone: 'America/Sao_Paulo',
      localStartDate: '2026-08-15',
      localEndDate: '2026-09-13',
    },
    comparison: { localStartDate: '2026-07-16', localEndDate: '2026-08-14' },
    summary: {
      netSalesCents: 0,
      validOrders: 0,
      averageTicketCents: null,
      comparison: { netSales: change, validOrders: change, averageTicket: change },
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
  }
}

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
    comparison: null,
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
    useEstablishmentSettingsQueryMock.mockReturnValue({
      settings: undefined,
    } as unknown as ReturnType<typeof useEstablishmentSettingsQuery>)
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

  afterEach(cleanup)

  it('renders independent loading status messages', () => {
    render(<DashboardPage />)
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
    const handleDrillDownMock = vi.fn()
    const page = { ...useDashboardPageMock(), handleDrillDown: handleDrillDownMock }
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

    expect(handleDrillDownMock.mock.calls.map(([{ section }]) => section).sort()).toEqual(
      ['cost_coverage', 'product_ranking', 'sales_channels', 'stock_attention'],
    )
  })

  it('retries a section without starting a manual refresh', () => {
    const page = useDashboardPageMock()
    const salesRefetchMock = vi.fn()
    const stockRefetchMock = vi.fn()
    const sales = { ...page.sales, isLoading: false, refetch: salesRefetchMock }
    const stock = { ...page.stock, isLoading: false, refetch: stockRefetchMock }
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

    expect(salesRefetchMock).toHaveBeenCalledTimes(2)
    expect(stockRefetchMock).toHaveBeenCalledTimes(2)
    expect(page.refresh).not.toHaveBeenCalled()
  })

  it('claims no update in the header during the first sales load', () => {
    render(<DashboardPage />)

    expect(screen.getByRole('heading', { name: 'Dashboard' }).id).toBe(
      'dashboard-heading',
    )
    expect(screen.queryByText(/^Atualizado/)).toBeNull()
    expect(screen.queryByText('Ainda não atualizado')).toBeNull()
    expect(screen.getAllByRole('status', { name: 'Carregando vendas' })).toHaveLength(1)
    expect(screen.getAllByRole('status')).toHaveLength(2)
  })

  describe('outdated data', () => {
    const salesRefetchMock = vi.fn()
    const stockRefetchMock = vi.fn()

    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date('2026-09-13T13:00:00Z'))
      salesRefetchMock.mockReset()
      stockRefetchMock.mockReset()
      useEstablishmentSettingsQueryMock.mockReturnValue({
        settings: undefined,
      } as unknown as ReturnType<typeof useEstablishmentSettingsQuery>)
      const page = useDashboardPageMock()
      useDashboardPageMock.mockReturnValue({
        ...page,
        sales: {
          ...page.sales,
          data: createSales(new Date('2026-09-13T13:00:00Z')),
          isLoading: false,
          isStale: true,
          refetch: salesRefetchMock,
        },
        stock: {
          ...page.stock,
          data: { updatedAt: new Date('2026-09-13T01:00:00Z'), items: [] },
          isLoading: false,
          isStale: true,
          refetch: stockRefetchMock,
        },
      } as unknown as ReturnType<typeof useDashboardPage>)
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    function outdatedWarning(message: string) {
      const warning = screen.getByText(message).closest('[role="status"]')
      return within(warning as HTMLElement)
    }

    const SALES_WARNING =
      'Dados de vendas desatualizados. Última atualização bem-sucedida hoje às 10:00.'
    const STOCK_WARNING =
      'Dados de estoque desatualizados. Última atualização bem-sucedida em 12 de set. às 22:00.'

    it('gives each warning the update time of its own source', () => {
      render(<DashboardPage />)

      expect(screen.getByText(SALES_WARNING).textContent).toBe(SALES_WARNING)
      expect(screen.getByText(STOCK_WARNING).textContent).toBe(STOCK_WARNING)
    })

    it('retries only the source of the selected warning', () => {
      render(<DashboardPage />)

      fireEvent.click(
        outdatedWarning(SALES_WARNING).getByRole('button', { name: 'Tentar novamente' }),
      )

      expect(salesRefetchMock).toHaveBeenCalledOnce()
      expect(stockRefetchMock).not.toHaveBeenCalled()

      fireEvent.click(
        outdatedWarning(STOCK_WARNING).getByRole('button', { name: 'Tentar novamente' }),
      )

      expect(stockRefetchMock).toHaveBeenCalledOnce()
      expect(salesRefetchMock).toHaveBeenCalledOnce()
    })
  })
})
