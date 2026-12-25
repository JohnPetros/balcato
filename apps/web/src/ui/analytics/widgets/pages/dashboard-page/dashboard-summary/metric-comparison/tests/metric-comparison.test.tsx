import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { MetricComparison } from '../index'

afterEach(cleanup)

describe('MetricComparison', () => {
  it.each([
    { absolute: 600, percentage: 20, variation: '+20,0%', difference: '+600' },
    { absolute: -300, percentage: -12.34, variation: '-12,3%', difference: '-300' },
    { absolute: 0, percentage: 0, variation: '+0,0%', difference: '0' },
    {
      absolute: 600,
      percentage: null,
      variation: 'Sem base de comparação',
      difference: '+600',
    },
  ])('shows $variation for a difference of $absolute', (scenario) => {
    render(
      <MetricComparison
        comparison={{ absolute: scenario.absolute, percentage: scenario.percentage }}
        formatAbsolute={String}
      />,
    )

    expect(screen.getByText(scenario.variation)).toBeTruthy()
    expect(screen.getByText(`Diferença: ${scenario.difference}`)).toBeTruthy()
  })
})
