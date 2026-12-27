import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { EstimatedMargin } from '../index'

afterEach(cleanup)

function renderMargin(overrides: Partial<SalesAnalytics['margin']> = {}) {
  const onCoverageDetails = vi.fn()
  const { container } = render(
    <EstimatedMargin
      margin={{
        coveredNetSalesCents: 8000,
        cogsCents: 3200,
        grossMarginCents: 4800,
        grossMarginPercentage: 60,
        comparison: { absolute: 800, percentage: 20 },
        coveragePercentage: 80,
        uncoveredNetSalesCents: 2000,
        affectedProducts: [],
        ...overrides,
      }}
      formatCurrency={(cents) => `R$ ${cents / 100}`}
      onCoverageDetails={onCoverageDetails}
    />,
  )
  return { cardText: container.textContent, onCoverageDetails }
}

describe('EstimatedMargin', () => {
  it('shows the amount, variation, percentage and coverage together', () => {
    const { cardText } = renderMargin()

    expect(cardText).toBe(
      'Margem bruta estimadaR$ 48+20,0%Diferença: +R$ 860,0% de margemCobertura de custos 80%Detalhes da cobertura',
    )
  })

  it('keeps the margin visible when its variation is unavailable', () => {
    const { cardText } = renderMargin({ comparison: null })

    expect(cardText).toContain('R$ 48Variação indisponível60,0% de margem')
    expect(cardText).not.toContain('Sem base de comparação')
  })

  it('shows an unavailable margin instead of zero without cost-covered sales', () => {
    const { cardText } = renderMargin({
      grossMarginCents: null,
      grossMarginPercentage: null,
      comparison: null,
      coveragePercentage: 0,
    })

    expect(cardText).toContain('IndisponívelVariação indisponívelCobertura de custos 0%')
    expect(cardText).not.toContain('de margem')
  })

  it('does not report a nearly complete coverage as complete', () => {
    const { cardText } = renderMargin({ coveragePercentage: 99.6 })

    expect(cardText).toContain('Cobertura de custos 99%')
  })

  it('opens the coverage details', () => {
    const { onCoverageDetails } = renderMargin()

    fireEvent.click(screen.getByRole('button', { name: 'Detalhes da cobertura' }))

    expect(onCoverageDetails).toHaveBeenCalledOnce()
  })
})
