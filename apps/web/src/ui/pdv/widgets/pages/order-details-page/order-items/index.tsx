import { AccompanimentSummary } from '@/ui/pdv/widgets/components/accompaniment-summary'
import type { OrderDetails } from '@balcato/core/pdv/domain/structures'

import { CATEGORY_ICONS, CATEGORY_SOFT_CLASSES } from '@/constants'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { cn } from '@/ui/shared/lib/utils'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { OrderItemConfiguration } from './order-item-configuration'

export type OrderItemsProps = { order: OrderDetails }

export const OrderItems = ({ order }: OrderItemsProps) => {
  const formatCurrency = useFormatCurrency()

  return (
    <section
      className='overflow-hidden rounded-2xl border border-border bg-card shadow-card'
      aria-labelledby='order-items-title'
    >
      <header className='border-b border-border-soft px-5 py-5 sm:px-6'>
        <h2 className='text-lg font-extrabold' id='order-items-title'>
          Itens do pedido
        </h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          Configuração e valores preservados no momento da venda.
        </p>
      </header>
      <div
        className='hidden border-b border-border-soft bg-muted/40 px-5 py-3 text-xs font-semibold text-muted-foreground sm:grid sm:grid-cols-[minmax(0,1fr)_80px_100px_100px] sm:gap-4 sm:px-6'
        data-slot='order-items-header'
      >
        <span>Produto</span>
        <span className='text-right'>Qtd.</span>
        <span className='text-right'>Unitário</span>
        <span className='text-right'>Total</span>
      </div>
      <div className='divide-y divide-border-soft'>
        {order.lines.map((line, linePosition) => {
          return (
            <article
              className='grid grid-cols-[minmax(0,1fr)_auto] gap-4 px-5 py-5 sm:grid-cols-[minmax(0,1fr)_80px_100px_100px] sm:items-center sm:px-6'
              data-slot='order-item-row'
              key={`${line.product.productId}-${line.size?.sizeId ?? 'default'}-${line.brand?.brandId ?? 'no-brand'}-${line.salePackaging?.salePackagingId ?? 'no-packaging'}-${line.baseUnitPrice}`}
            >
              <div className='flex min-w-0 items-start gap-3'>
                <span
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-xl',
                    CATEGORY_SOFT_CLASSES[line.product.kind],
                  )}
                >
                  <Icon className='size-5' name={CATEGORY_ICONS[line.product.kind]} />
                </span>
                <div className='min-w-0'>
                  <h3 className='font-extrabold'>{line.product.name}</h3>
                  <OrderItemConfiguration
                    line={line}
                    unitPrice={formatCurrency(line.baseUnitPrice)}
                  />
                  <AccompanimentSummary accompaniments={line.accompaniments} />
                  {order.cancellation ? (
                    <fieldset
                      aria-label='Destino do estoque'
                      className='mt-2 flex flex-wrap gap-2'
                    >
                      <legend className='sr-only'>Destino do estoque</legend>
                      {[
                        ...new Set(
                          order.cancellation.outcomes
                            .filter((outcome) => outcome.linePosition === linePosition)
                            .map((outcome) => outcome.outcome)
                            .filter((outcome) => outcome !== 'skipped'),
                        ),
                      ].map((outcome) => (
                        <span
                          className={cn(
                            'inline-flex min-h-6 items-center rounded-full px-2.5 py-1 text-xs font-bold',
                            outcome === 'lost'
                              ? 'bg-danger-soft text-danger'
                              : 'bg-success-soft text-success',
                          )}
                          key={outcome}
                        >
                          {outcome === 'lost'
                            ? 'Registrado como perda'
                            : 'Devolvido ao estoque'}
                        </span>
                      ))}
                    </fieldset>
                  ) : null}
                </div>
              </div>
              <div className='hidden sm:block sm:text-right'>
                <span className='text-xs text-muted-foreground sm:sr-only'>
                  Quantidade{' '}
                </span>
                <span className='font-semibold'>{line.quantity}</span>
              </div>
              <div className='hidden sm:block sm:text-right'>
                <span className='text-xs text-muted-foreground sm:sr-only'>
                  Unitário{' '}
                </span>
                <span className='font-semibold'>
                  {formatCurrency(line.baseUnitPrice)}
                </span>
              </div>
              <div className='text-right'>
                <span className='sr-only'>Total </span>
                <span className='font-extrabold'>
                  {formatCurrency(
                    (Math.round(line.baseUnitPrice * 100) * line.quantity) / 100,
                  )}
                </span>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
