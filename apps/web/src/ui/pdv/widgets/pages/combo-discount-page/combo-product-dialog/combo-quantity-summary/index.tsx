import { Button } from '@/ui/shadcn/button'

export type ComboQuantitySummaryProps = {
  quantity: number
  subtotalLabel: string
  unitPriceLabel: string
  onDecrease: () => void
  onIncrease: () => void
}

export const ComboQuantitySummary = ({
  quantity,
  subtotalLabel,
  unitPriceLabel,
  onDecrease,
  onIncrease,
}: ComboQuantitySummaryProps) => (
  <div className='flex flex-col gap-3 sm:flex-row sm:items-end'>
    <div className='flex flex-col gap-2 sm:w-40'>
      <span className='text-sm font-extrabold'>Quantidade</span>
      <div className='flex h-11 items-center justify-between rounded-[10px] border border-border bg-card px-1'>
        <Button
          aria-label='Diminuir quantidade'
          onClick={onDecrease}
          size='icon'
          type='button'
          variant='ghost'
        >
          −
        </Button>
        <output
          aria-label='Quantidade selecionada'
          className='min-w-8 text-center font-extrabold'
        >
          {quantity}
        </output>
        <Button
          aria-label='Aumentar quantidade'
          onClick={onIncrease}
          size='icon'
          type='button'
          variant='ghost'
        >
          +
        </Button>
      </div>
    </div>
    <dl className='flex flex-1 items-center justify-between gap-3 rounded-[11px] bg-accent px-3.5 py-2.5'>
      <div>
        <dt className='text-[11px] font-bold tracking-wide text-muted-foreground uppercase'>
          Preço unitário
        </dt>
        <dd className='text-sm font-extrabold'>{unitPriceLabel}</dd>
      </div>
      <div className='text-right'>
        <dt className='text-[11px] font-extrabold tracking-wide text-primary uppercase'>
          Subtotal
        </dt>
        <dd className='text-lg font-black text-primary'>{subtotalLabel}</dd>
      </div>
    </dl>
  </div>
)
