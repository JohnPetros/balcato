import { Button } from '@/ui/shadcn/button'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type ResaleQuantityFieldProps = {
  note: string
  quantity: number
  title: string
  onQuantityChange: (quantity: number) => void
}

export const ResaleQuantityField = ({
  note,
  quantity,
  title,
  onQuantityChange,
}: ResaleQuantityFieldProps) => (
  <section
    aria-labelledby='resale-quantity-title'
    className='flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-soft p-4'
  >
    <div className='min-w-0 flex-1 basis-48'>
      <h3 className='text-sm font-extrabold' id='resale-quantity-title'>
        {title}
      </h3>
      <p aria-live='polite' className='text-xs text-muted-foreground'>
        {note}
      </p>
    </div>
    <div className='flex items-center rounded-lg border bg-card'>
      <Button
        aria-label='Diminuir quantidade'
        className='size-11 rounded-r-none'
        disabled={quantity <= 1}
        onClick={() => onQuantityChange(quantity - 1)}
        size='icon'
        type='button'
        variant='ghost'
      >
        <span aria-hidden='true'>−</span>
      </Button>
      <output aria-label='Quantidade' className='min-w-9 text-center font-extrabold'>
        {quantity}
      </output>
      <Button
        aria-label='Aumentar quantidade'
        className='size-11 rounded-l-none'
        disabled={quantity >= 999}
        onClick={() => onQuantityChange(quantity + 1)}
        size='icon'
        type='button'
        variant='ghost'
      >
        <Icon name='plus' />
      </Button>
    </div>
  </section>
)
