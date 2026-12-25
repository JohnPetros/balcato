import { useFormatFixedPercentage } from '@/ui/shared/hooks/use-format-fixed-percentage'
import type { MetricComparisonProps } from './index'

const DIRECTION_STYLES = {
  up: { icon: 'arrow-up', tone: 'text-success' },
  down: { icon: 'arrow-down', tone: 'text-danger' },
  neutral: { icon: 'arrow-down-up', tone: 'text-muted-foreground' },
} as const

export function useMetricComparison({
  comparison,
  formatAbsolute,
}: MetricComparisonProps) {
  const formatFixedPercentage = useFormatFixedPercentage()
  const { absolute, percentage } = comparison
  const direction = absolute === 0 ? 'neutral' : absolute > 0 ? 'up' : 'down'
  const percentageSign = percentage !== null && percentage >= 0 ? '+' : ''

  return {
    ...DIRECTION_STYLES[direction],
    variation:
      percentage === null
        ? 'Sem base de comparação'
        : `${percentageSign}${formatFixedPercentage(percentage)}`,
    difference: `${absolute > 0 ? '+' : ''}${formatAbsolute(absolute)}`,
  }
}
