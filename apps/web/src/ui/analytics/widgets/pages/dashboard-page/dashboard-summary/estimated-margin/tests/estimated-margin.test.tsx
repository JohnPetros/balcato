import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { EstimatedMargin } from '../index'

afterEach(cleanup)

const margin: SalesAnalytics['margin'] = {
  coveredNetSalesCents: 8000,
  cogsCents: 3200,
  grossMarginCents: 4800,
  grossMarginPercentage: 60,
  comparison: { absolute: 800, percentage: 20 },
  coveragePercentage: 80,
  uncoveredNetSalesCents: 2000,
  affectedProducts: [],
}

function renderMargin(overrides: Partial<SalesAnalytics['margin']> = {}) {
  const onCoverageDetails = vi.fn()
  render(
    <EstimatedMargin
      margin={{ ...margin, ...overrides }}
      formatCurrency={(cents) => `R$ ${cents / 100}`}
      onCoverageDetails={onCoverageDetails}
    />,
  )
  return { onCoverageDetails }
}

describe('EstimatedMargin', () => {
  it('shows the amount, percentage, variation and coverage together', () => {
    renderMargin()

    expect(screen.getByText('R$ 48')).toBeTruthy()
    expect(screen.getByText('60,0% de margem')).toBeTruthy()
    expect(screen.getByText('+20,0%')).toBeTruthy()
    expect(screen.getByText('Diferença: +R$ 8')).toBeTruthy()
    expect(screen.getByText(/Cobertura de custos 80%/)).toBeTruthy()
  })

  it('keeps the margin visible when its variation is unavailable', () => {
    renderMargin({ comparison: null })

    expect(screen.getByText('R$ 48')).toBeTruthy()
    expect(screen.getByText('60,0% de margem')).toBeTruthy()
    expect(screen.getByText('Variação indisponível')).toBeTruthy()
    expect(screen.queryByText('Sem base de comparação')).toBeNull()
  })

  it('shows an unavailable margin instead of zero without cost-covered sales', () => {
    renderMargin({
      grossMarginCents: null,
      grossMarginPercentage: null,
      comparison: null,
      coveragePercentage: 0,
    })

    expect(screen.getByText('Indisponível')).toBeTruthy()
    expect(screen.queryByText(/de margem/)).toBeNull()
    expect(screen.getByText(/Cobertura de custos 0%/)).toBeTruthy()
  })

  it('opens the coverage details', () => {
    const { onCoverageDetails } = renderMargin()

    fireEvent.click(screen.getByRole('button', { name: 'Detalhes da cobertura' }))

    expect(onCoverageDetails).toHaveBeenCalledOnce()
  })
})
