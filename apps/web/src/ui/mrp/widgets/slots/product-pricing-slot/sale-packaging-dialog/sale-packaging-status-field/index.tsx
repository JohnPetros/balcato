import { Switch } from '@/ui/shadcn/switch'

export type SalePackagingStatusFieldProps = {
  isActive: boolean
  onActiveChange: (isActive: boolean) => void
  salePackagingName: string
}

export const SalePackagingStatusField = ({
  isActive,
  onActiveChange,
  salePackagingName,
}: SalePackagingStatusFieldProps) => (
  <div className='grid gap-2'>
    <p className='text-sm font-bold'>Status da embalagem</p>
    <div className='flex min-h-11 items-center gap-3 rounded-xl border border-border px-3.5 py-3 text-sm font-bold'>
      <Switch
        aria-describedby='sale-packaging-status-hint'
        aria-label={`Embalagem ${salePackagingName} ativa`}
        checked={isActive}
        className='relative data-checked:bg-(--success-vivid) after:absolute after:inset-x-0 after:-inset-y-2.5'
        onCheckedChange={onActiveChange}
      />
      {isActive ? 'Ativa' : 'Inativa'}
    </div>
    <p className='text-xs text-muted-foreground' id='sale-packaging-status-hint'>
      Embalagens inativas não aparecem no PDV e continuam cadastradas.
    </p>
  </div>
)
