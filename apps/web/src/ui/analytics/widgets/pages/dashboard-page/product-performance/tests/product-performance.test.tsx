import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { ProductPerformance } from '../index'

afterEach(cleanup)

type ProductRow = SalesAnalytics['products']['byNetSales'][number]

function buildRow(overrides: Partial<ProductRow>): ProductRow {
  return {
    productSnapshotId: 'product-1',
    name: 'Milk-shake Morango',
    currentProductId: null,
    netSalesCents: 10000,
    quantity: 44,
    cogsCents: 3200,
    marginPercentage: 60,
    coveragePercentage: 80,
    ...overrides,
  }
}

function getRowText() {
  return screen.getByRole('listitem').textContent
}

function renderRanking(row: ProductRow) {
  return render(
    <ProductPerformance
      analytics={
        {
          products: { byNetSales: [row], byQuantity: [row] },
        } as unknown as SalesAnalytics
      }
    />,
  )
}

describe('ProductPerformance', () => {
  it('shows margin and coverage for a partially covered product in both orders', () => {
    renderRanking(buildRow({}))

    expect(getRowText()).toContain('44 unidades · margem 60% · cobertura de custos 80%')

    fireEvent.click(screen.getByRole('button', { name: 'Qtd.' }))

    expect(getRowText()).toContain('44 unidades · margem 60% · cobertura de custos 80%')
  })

  it.each([
    { coveragePercentage: 99.6, displayed: '99%' },
    { coveragePercentage: 0.4, displayed: '1%' },
  ])(
    'never rounds a partial coverage of $coveragePercentage to complete or absent',
    (scenario) => {
      renderRanking(buildRow({ coveragePercentage: scenario.coveragePercentage }))

      expect(getRowText()).toContain(`cobertura de custos ${scenario.displayed}`)
    },
  )

  it('shows only the margin for a fully covered product', () => {
    renderRanking(buildRow({ coveragePercentage: 100 }))

    expect(getRowText()).toContain('44 unidades · margem 60%')
    expect(getRowText()).not.toContain('cobertura')
  })

  it('shows an unavailable margin only without cost-covered sales', () => {
    renderRanking(buildRow({ marginPercentage: null, coveragePercentage: 0 }))

    expect(getRowText()).toContain(
      '44 unidades · margem indisponível · cobertura de custos 0%',
    )
  })
})
