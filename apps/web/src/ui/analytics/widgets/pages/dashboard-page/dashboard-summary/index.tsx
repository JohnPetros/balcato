import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { EstimatedMargin } from './estimated-margin'
import { MetricComparison } from './metric-comparison'

export const DashboardSummary = ({
  analytics,
  onCoverageDetails = () => undefined,
}: {
  analytics: SalesAnalytics
  onCoverageDetails?: () => void
}) => (
  <section
    aria-labelledby='dashboard-summary-heading'
    className='grid overflow-hidden rounded-2xl border bg-card shadow-card sm:grid-cols-2 xl:grid-cols-4'
  >
    <h2 id='dashboard-summary-heading' className='sr-only'>
      Resumo de vendas
    </h2>
    <Metric
      icon='credit-card'
      label='Vendas líquidas'
      value={formatCurrency(analytics.summary.netSalesCents)}
      comparison={analytics.summary.comparison.netSales}
      formatAbsolute={formatCurrency}
    />
    <Metric
      icon='clipboard-list'
      label='Pedidos válidos'
      value={String(analytics.summary.validOrders)}
      comparison={analytics.summary.comparison.validOrders}
    />
    <Metric
      icon='calculator'
      label='Ticket médio'
      value={
        analytics.summary.averageTicketCents === null
          ? 'Indisponível'
          : formatCurrency(analytics.summary.averageTicketCents)
      }
      comparison={analytics.summary.comparison.averageTicket}
      formatAbsolute={formatCurrency}
    />
    <EstimatedMargin
      margin={analytics.margin}
      formatCurrency={formatCurrency}
      onCoverageDetails={onCoverageDetails}
    />
  </section>
)

const formatCurrency = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    cents / 100,
  )

const Metric = ({
  comparison,
  formatAbsolute = (value: number) => value.toLocaleString('pt-BR'),
  icon,
  label,
  value,
}: {
  comparison: { absolute: number; percentage: number | null }
  formatAbsolute?: (value: number) => string
  icon: 'calculator' | 'clipboard-list' | 'credit-card'
  label: string
  value: string
}) => (
  <div className='border-b p-4 sm:border-r xl:border-b-0'>
    <div className='flex items-start justify-between gap-3'>
      <p className='text-xs font-bold uppercase tracking-wide text-muted-foreground'>
        {label}
      </p>
      <span className='grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-primary'>
        <Icon name={icon} className='size-4' />
      </span>
    </div>
    <p className='mt-2 text-2xl font-extrabold tracking-tight'>{value}</p>
    <MetricComparison comparison={comparison} formatAbsolute={formatAbsolute} />
  </div>
)
