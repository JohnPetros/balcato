import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MetricComparison } from '../index'
import { useMetricComparison } from '../use-metric-comparison'

vi.mock('../use-metric-comparison', () => ({
  useMetricComparison: vi.fn(),
}))

const useMetricComparisonMock = vi.mocked(useMetricComparison)

afterEach(cleanup)

describe('MetricComparison', () => {
  beforeEach(() => {
    useMetricComparisonMock.mockReset()
    useMetricComparisonMock.mockReturnValue({
      icon: 'arrow-up',
      tone: 'text-success',
      variation: '+20,0%',
      difference: '+R$ 6,00',
    })
  })

  it('shows the variation followed by the absolute difference', () => {
    const { container } = render(
      <MetricComparison
        comparison={{ absolute: 600, percentage: 20 }}
        formatAbsolute={String}
      />,
    )

    expect(container.textContent).toBe('+20,0%Diferença: +R$ 6,00')
  })
})
