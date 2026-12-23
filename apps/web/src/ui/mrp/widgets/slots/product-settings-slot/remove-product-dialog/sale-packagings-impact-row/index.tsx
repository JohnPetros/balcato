import { Icon } from '@/ui/shared/widgets/components/icon'

export type SalePackagingsImpactRowProps = {
  count: number
}

export const SalePackagingsImpactRow = ({ count }: SalePackagingsImpactRowProps) => (
  <div className='flex items-center gap-2 border-t border-border-soft pt-2 text-sm'>
    <Icon className='size-4 shrink-0 text-muted-foreground' name='package' />
    <span className='text-muted-foreground'>
      {count} {count === 1 ? 'embalagem' : 'embalagens'} de venda
    </span>
  </div>
)
