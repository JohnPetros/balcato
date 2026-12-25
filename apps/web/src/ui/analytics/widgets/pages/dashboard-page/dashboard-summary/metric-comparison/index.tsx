import { Icon } from '@/ui/shared/widgets/components/icon'
import { useMetricComparison } from './use-metric-comparison'

export type MetricComparisonProps = {
  comparison: { absolute: number; percentage: number | null }
  formatAbsolute: (value: number) => string
}

export const MetricComparison = (props: MetricComparisonProps) => {
  const { difference, icon, tone, variation } = useMetricComparison(props)

  return (
    <p className={`mt-3 space-y-1 text-xs ${tone}`}>
      <span className='flex items-center gap-1'>
        <Icon name={icon} className='size-3.5 shrink-0' aria-hidden='true' />
        <span className='font-bold'>{variation}</span>
      </span>
      <span className='block pl-5 text-muted-foreground'>Diferença: {difference}</span>
    </p>
  )
}
