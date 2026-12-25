import type { MetricComparisonProps } from './index'

const PT_BR_VARIATION_FORMATTER = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const DIRECTION_STYLES = {
  up: { icon: 'arrow-up', tone: 'text-success' },
  down: { icon: 'arrow-down', tone: 'text-danger' },
  neutral: { icon: 'arrow-down-up', tone: 'text-muted-foreground' },
} as const

export function useMetricComparison({
  comparison,
  formatAbsolute,
}: MetricComparisonProps) {
  const { absolute, percentage } = comparison
  const direction = absolute === 0 ? 'neutral' : absolute > 0 ? 'up' : 'down'
  const percentageSign = percentage !== null && percentage >= 0 ? '+' : ''

  return {
    ...DIRECTION_STYLES[direction],
    variation:
      percentage === null
        ? 'Sem base de comparação'
        : `${percentageSign}${PT_BR_VARIATION_FORMATTER.format(percentage)}%`,
    difference: `${absolute > 0 ? '+' : ''}${formatAbsolute(absolute)}`,
  }
}
