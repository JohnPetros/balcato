import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import type { ProductTelemetryDashboardDrillDown } from '@balcato/core/shared/interfaces'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { Anchor } from '@/ui/shared/widgets/components/anchor'

export type ChannelPerformanceProps = {
  analytics: SalesAnalytics
  onDrillDown: (drillDown: ProductTelemetryDashboardDrillDown) => void
}

export const ChannelPerformance = ({
  analytics,
  onDrillDown,
}: ChannelPerformanceProps) => {
  const formatCurrency = useFormatCurrency()

  return (
    <section aria-labelledby='channel-performance-heading'>
      <div className='flex items-start justify-between gap-3'>
        <div>
          <h2 id='channel-performance-heading' className='text-lg font-extrabold'>
            Canais de venda
          </h2>
          <p className='mt-1 text-xs text-muted-foreground'>
            Participação nas vendas líquidas
          </p>
        </div>
        <Anchor
          route='salesChannels'
          aria-label='Ver canais de venda'
          className='text-primary'
          onClick={() =>
            onDrillDown({ section: 'sales_channels', destination: 'sales_channels' })
          }
        >
          ↗
        </Anchor>
      </div>
      <ul className='mt-5 space-y-4'>
        {analytics.channels.map((channel, index) => (
          <li key={`${channel.snapshotId ?? 'none'}-${channel.name}`}>
            <div className='flex justify-between gap-3 text-sm font-bold'>
              {channel.currentId ? (
                <Anchor
                  route='salesChannels'
                  className='wrap-anywhere hover:text-primary'
                >
                  {channel.name}
                </Anchor>
              ) : (
                <span className='wrap-anywhere'>{channel.name}</span>
              )}
              <span className='shrink-0'>
                {formatCurrency(channel.netSalesCents / 100)} ·{' '}
                {channel.sharePercentage.toFixed(0)}%
              </span>
            </div>
            <div className='mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted'>
              <div
                className={`h-full rounded-full ${index % 3 === 0 ? 'bg-primary' : index % 3 === 1 ? 'bg-chart-5' : 'bg-success'}`}
                style={{ width: `${Math.min(100, channel.sharePercentage)}%` }}
              />
            </div>
            <p className='mt-1 text-xs text-muted-foreground'>
              {channel.validOrders} {channel.validOrders === 1 ? 'pedido' : 'pedidos'} ·
              ticket {formatCurrency(channel.averageTicketCents / 100)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
