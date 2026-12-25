import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { DashboardPage } from '../index'
import { useDashboardPage } from '../use-dashboard-page'

vi.mock('../use-dashboard-page', () => ({ useDashboardPage: vi.fn() }))

const useDashboardPageMock = vi.mocked(useDashboardPage)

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

  it('claims no update in the header during the first sales load', () => {
    render(<DashboardPage />)

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeTruthy()
    expect(screen.queryByText(/^Atualizado/)).toBeNull()
    expect(screen.queryByText('Ainda não atualizado')).toBeNull()
    expect(screen.getAllByRole('status', { name: 'Carregando vendas' })).toHaveLength(1)
    expect(screen.getAllByRole('status')).toHaveLength(2)
  })
})
