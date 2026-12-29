import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'

import { ROUTES } from '@/constants/routes'
import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'

import { CostCoverageDialog } from '../index'

vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, params, route, search: _search, ...props }: AnchorProps) => (
    <a href={ROUTES[route].replace('$productId', params?.productId ?? '')} {...props}>
      {children}
    </a>
  ),
}))

afterEach(cleanup)

describe('CostCoverageDialog', () => {
  const analytics = {
    margin: {
      coveragePercentage: 100,
      cogsCents: 9276,
      uncoveredNetSalesCents: 0,
      affectedProducts: [],
    },
  } as unknown as SalesAnalytics

  it('renders the coverage details as an accessible modal dialog', () => {
    render(
      <CostCoverageDialog
        analytics={analytics}
        onClose={vi.fn()}
        onDrillDown={vi.fn()}
        open
      />,
    )

    expect(
      screen.getByRole('dialog', { name: 'Detalhes da cobertura de custos' }),
    ).toBeTruthy()
    expect(
      screen.getByText('Todas as vendas do período possuem cobertura de custos.'),
    ).toBeTruthy()
    expect(screen.getByText('Custo dos produtos vendidos (CMV)')).toBeTruthy()
    expect(screen.getByText('R$ 92,76')).toBeTruthy()
  })

  it('does not report a nearly complete coverage as complete', () => {
    render(
      <CostCoverageDialog
        analytics={
          {
            margin: { ...analytics.margin, coveragePercentage: 99.6 },
          } as unknown as SalesAnalytics
        }
        onClose={vi.fn()}
        onDrillDown={vi.fn()}
        open
      />,
    )

    expect(screen.getByText('Cobertura').nextSibling?.textContent).toBe('99%')
  })

  it('closes through the localized close control', () => {
    const onClose = vi.fn()

    render(<CostCoverageDialog onClose={onClose} onDrillDown={vi.fn()} open />)
    fireEvent.click(screen.getByRole('button', { name: 'Fechar detalhes da cobertura' }))

    expect(onClose).toHaveBeenCalledOnce()
  })

  it('reports an affected product link and none for a deleted product', () => {
    const onDrillDownMock = vi.fn()
    const affected = {
      margin: {
        ...analytics.margin,
        affectedProducts: [
          { name: 'Café', currentProductId: 'product-1' },
          { name: 'Bolo', currentProductId: null },
        ],
      },
    } as unknown as SalesAnalytics
    render(
      <CostCoverageDialog
        analytics={affected}
        onClose={vi.fn()}
        onDrillDown={onDrillDownMock}
        open
      />,
    )

    fireEvent.click(screen.getByRole('link', { name: 'Café' }))
    fireEvent.click(screen.getByText('Bolo'))

    expect(screen.queryByRole('link', { name: 'Bolo' })).toBeNull()
    expect(onDrillDownMock.mock.calls).toEqual([
      [{ section: 'cost_coverage', destination: 'product_details' }],
    ])
  })
})
