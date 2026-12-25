import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { MetricComparison } from '../metric-comparison'

const PT_BR_MARGIN_FORMATTER = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export type EstimatedMarginProps = {
  margin: SalesAnalytics['margin']
  formatCurrency: (cents: number) => string
  onCoverageDetails: () => void
}

export const EstimatedMargin = ({
  margin,
  formatCurrency,
  onCoverageDetails,
}: EstimatedMarginProps) => (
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
      <MetricComparison comparison={margin.comparison} formatAbsolute={formatCurrency} />
    )}
    {margin.grossMarginPercentage === null ? null : (
      <p className='mt-1 text-xs text-muted-foreground'>
        {PT_BR_MARGIN_FORMATTER.format(margin.grossMarginPercentage)}% de margem
      </p>
    )}
    <div className='mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs text-muted-foreground'>
      <span>Cobertura de custos {margin.coveragePercentage.toFixed(0)}%</span>
      <button
        type='button'
        className='font-bold text-warning underline-offset-2 hover:underline'
        onClick={onCoverageDetails}
      >
        Detalhes da cobertura
      </button>
    </div>
  </div>
)
