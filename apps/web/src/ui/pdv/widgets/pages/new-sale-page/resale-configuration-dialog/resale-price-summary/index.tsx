import { Icon } from '@/ui/shared/widgets/components/icon'

export type ResalePriceSummaryProps = {
  baseLabel: string
  channelLabel: string
  subtotalLabel: string
  subtotalTitle: string
  unitPriceLabel: string
}

export const ResalePriceSummary = ({
  baseLabel,
  channelLabel,
  subtotalLabel,
  subtotalTitle,
  unitPriceLabel,
}: ResalePriceSummaryProps) => (
  <section aria-label='Preço' className='space-y-2 rounded-xl bg-muted p-4'>
    <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs'>
      <p className='flex items-center gap-1.5 font-extrabold'>
        <Icon className='size-3.5' name='store' />
        {channelLabel}
      </p>
      <p className='font-medium text-muted-foreground'>{baseLabel}</p>
    </div>
    <div className='flex flex-wrap items-end justify-between gap-x-4 gap-y-2'>
      <div>
        <p className='text-[11px] font-bold tracking-wide text-muted-foreground uppercase'>
          Preço unitário final
        </p>
        <p className='text-lg font-black'>{unitPriceLabel}</p>
      </div>
      <div className='ml-auto text-right'>
        <p className='text-[11px] font-bold tracking-wide text-muted-foreground uppercase'>
          {subtotalTitle}
        </p>
        <p className='text-2xl font-black'>{subtotalLabel}</p>
      </div>
    </div>
  </section>
)
