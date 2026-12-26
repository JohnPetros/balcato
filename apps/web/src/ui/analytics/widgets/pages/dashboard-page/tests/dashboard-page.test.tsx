import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { DashboardPage } from '../index'
import { useOutdatedDataWarning } from '../outdated-data-warning/use-outdated-data-warning'
import { useDashboardPage } from '../use-dashboard-page'

vi.mock('../use-dashboard-page', () => ({ useDashboardPage: vi.fn() }))

vi.mock('../outdated-data-warning/use-outdated-data-warning', () => ({
  useOutdatedDataWarning: vi.fn(),
}))
vi.mock('../dashboard-summary', () => ({ DashboardSummary: () => null }))
vi.mock('../dashboard-sales-status', () => ({ DashboardSalesStatus: () => null }))
vi.mock('../stock-attention', () => ({ StockAttentionWidget: () => null }))
vi.mock('../cost-coverage-dialog', () => ({ CostCoverageDialog: () => null }))

const useDashboardPageMock = vi.mocked(useDashboardPage)
const useOutdatedDataWarningMock = vi.mocked(useOutdatedDataWarning)

describe('DashboardPage', () => {
  beforeEach(() => {
    useDashboardPageMock.mockReturnValue({
      period: 'last-30-days',
      setPeriod: vi.fn(),
      refresh: vi.fn(),
      isRefreshing: false,
      coverageOpen: false,
      handleCoverageOpenChange: vi.fn(),
      sales: {
        data: undefined,
        error: null,
        isLoading: true,
        isRefreshing: false,
        isStale: false,
        refetch: vi.fn(),
      },
      stock: {
        data: undefined,
        error: null,
        isLoading: true,
        isRefreshing: false,
        isStale: false,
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

  it('gives each outdated warning the update time of its own source', () => {
    const salesUpdatedAt = new Date('2026-09-13T13:00:00Z')
    const stockUpdatedAt = new Date('2026-09-13T01:00:00Z')
    useOutdatedDataWarningMock.mockReturnValue({ lastUpdate: 'hoje às 10:00' })
    const page = useDashboardPageMock()
    useDashboardPageMock.mockReturnValue({
      ...page,
      sales: {
        ...page.sales,
        data: {
          updatedAt: salesUpdatedAt,
          selected: {
            timeZone: 'America/Sao_Paulo',
            localStartDate: '2026-08-15',
            localEndDate: '2026-09-13',
          },
          comparison: { localStartDate: '2026-07-16', localEndDate: '2026-08-14' },
          summary: { validOrders: 0 },
          cancellations: { count: 0 },
        },
        isLoading: false,
        isStale: true,
      },
      stock: {
        ...page.stock,
        data: { updatedAt: stockUpdatedAt, items: [] },
        isLoading: false,
        isStale: true,
      },
    } as unknown as ReturnType<typeof useDashboardPage>)

    render(<DashboardPage />)

    expect(useOutdatedDataWarningMock).toHaveBeenCalledWith({
      updatedAt: salesUpdatedAt,
      timeZone: 'America/Sao_Paulo',
    })
    expect(useOutdatedDataWarningMock).toHaveBeenCalledWith({
      updatedAt: stockUpdatedAt,
      timeZone: 'America/Sao_Paulo',
    })
  })
})
