import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { Button } from '@/ui/shadcn/button'
import { useFormatCoverage } from '@/ui/shared/hooks/use-format-coverage'
import { useFormatFixedPercentage } from '@/ui/shared/hooks/use-format-fixed-percentage'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { MetricComparison } from '../metric-comparison'

export type EstimatedMarginProps = {
  margin: SalesAnalytics['margin']
  formatCurrency: (cents: number) => string
  onCoverageDetails: () => void
}

export const EstimatedMargin = ({
  margin,
  formatCurrency,
  onCoverageDetails,
}: EstimatedMarginProps) => {
  const formatCoverage = useFormatCoverage()
  const formatFixedPercentage = useFormatFixedPercentage()

  return (
    <div className='border-b p-4 sm:border-r xl:border-b-0 xl:border-r-0'>
      <div className='flex items-start justify-between gap-3'>
        <p className='text-xs font-bold uppercase tracking-wide text-muted-foreground'>
          Margem bruta estimada
        </p>
        <span className='grid size-8 shrink-0 place-items-center rounded-lg bg-warning-soft text-warning'>
          <Icon name='calculator' className='size-4' />
        </span>
      </div>
      <p className='mt-2 text-2xl font-extrabold tracking-tight'>
        {margin.grossMarginCents === null
          ? 'Indisponível'
          : formatCurrency(margin.grossMarginCents)}
      </p>
      {margin.comparison === null ? (
        <p className='mt-3 text-xs text-muted-foreground'>Variação indisponível</p>
      ) : (
        <MetricComparison
          comparison={margin.comparison}
          formatAbsolute={formatCurrency}
        />
      )}
      {margin.grossMarginPercentage === null ? null : (
        <p className='mt-1 text-xs text-muted-foreground'>
          {formatFixedPercentage(margin.grossMarginPercentage)} de margem
        </p>
      )}
      <div className='mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground'>
        <span>Cobertura de custos {formatCoverage(margin.coveragePercentage)}</span>
        <Button
          type='button'
          variant='link'
          className='relative h-auto border-0 p-0 text-xs font-bold text-warning after:absolute after:inset-x-0 after:-inset-y-3.5 focus-visible:border-0'
          onClick={onCoverageDetails}
        >
          Detalhes da cobertura
        </Button>
      </div>
    </div>
  )
}
