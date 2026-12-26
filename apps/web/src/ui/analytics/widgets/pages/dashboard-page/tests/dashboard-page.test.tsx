import type { ReactNode } from 'react'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'

import { useEstablishmentSettingsQuery } from '@/ui/identity/hooks/use-establishment-settings-query'

import { DashboardPage } from '../index'
import { useDashboardPage } from '../use-dashboard-page'

vi.mock('../use-dashboard-page', () => ({ useDashboardPage: vi.fn() }))
vi.mock('@/ui/identity/hooks/use-establishment-settings-query', () => ({
  useEstablishmentSettingsQuery: vi.fn(),
}))
vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children }: { children: ReactNode }) => <a href='/'>{children}</a>,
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

  describe('outdated data', () => {
    const salesRefetch = vi.fn()
    const stockRefetch = vi.fn()

    beforeEach(() => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date('2026-09-13T13:00:00Z'))
      salesRefetch.mockReset()
      stockRefetch.mockReset()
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
          refetch: salesRefetch,
        },
        stock: {
          ...page.stock,
          data: { updatedAt: new Date('2026-09-13T01:00:00Z'), items: [] },
          isLoading: false,
          isStale: true,
          refetch: stockRefetch,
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

      expect(salesRefetch).toHaveBeenCalledOnce()
      expect(stockRefetch).not.toHaveBeenCalled()

      fireEvent.click(
        outdatedWarning(STOCK_WARNING).getByRole('button', { name: 'Tentar novamente' }),
      )

      expect(stockRefetch).toHaveBeenCalledOnce()
      expect(salesRefetch).toHaveBeenCalledOnce()
    })
  })
})
