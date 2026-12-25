import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useMetricComparison } from '../use-metric-comparison'

describe('useMetricComparison', () => {
  it.each([
    {
      comparison: { absolute: 600, percentage: 20 },
      expected: {
        icon: 'arrow-up',
        tone: 'text-success',
        variation: '+20,0%',
        difference: '+600',
      },
    },
    {
      comparison: { absolute: -300, percentage: -12.34 },
      expected: {
        icon: 'arrow-down',
        tone: 'text-danger',
        variation: '-12,3%',
        difference: '-300',
      },
    },
    {
      comparison: { absolute: 0, percentage: 0 },
      expected: {
        icon: 'arrow-down-up',
        tone: 'text-muted-foreground',
        variation: '+0,0%',
        difference: '0',
      },
    },
    {
      comparison: { absolute: 600, percentage: null },
      expected: {
        icon: 'arrow-up',
        tone: 'text-success',
        variation: 'Sem base de comparação',
        difference: '+600',
      },
    },
  ])('describes $comparison', ({ comparison, expected }) => {
    const { result } = renderHook(() =>
      useMetricComparison({ comparison, formatAbsolute: String }),
    )

    expect(result.current).toEqual(expected)
  })
})
