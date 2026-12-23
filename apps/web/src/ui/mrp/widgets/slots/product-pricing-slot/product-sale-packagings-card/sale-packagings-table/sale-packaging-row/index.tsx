import type { SalePackaging } from '@balcato/core/mrp/domain/entities'

import { Badge } from '@/ui/shadcn/badge'
import { Button } from '@/ui/shadcn/button'
import { Switch } from '@/ui/shadcn/switch'
import { TableCell, TableRow } from '@/ui/shadcn/table'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { useFormatQuantity } from '@/ui/shared/hooks/use-format-quantity'
import { cn } from '@/ui/shared/lib/utils'
import { Icon } from '@/ui/shared/widgets/components/icon'

const INACTIVE_LABEL = 'Inativa · fora do PDV'
// The pseudo-element grows the 24px switch to a 44px touch target.
const SWITCH_CLASS =
  'relative data-checked:bg-(--success-vivid) after:absolute after:inset-x-0 after:-inset-y-2.5'
// The pseudo-element grows the 30px action to a 44px touch target.
const ACTION_CLASS =
  'relative h-7.5 gap-1 rounded-sm bg-card px-2.5 text-xs font-semibold after:absolute after:inset-x-0 after:-inset-y-2'

export type SalePackagingRowProps = {
  canManage: boolean
  onEdit: (salePackaging: SalePackaging, target: HTMLElement) => void
  onRemove: (salePackaging: SalePackaging, target: HTMLElement) => void
  onStatusChange: (salePackagingId: string, isActive: boolean) => void
  pendingStatus?: boolean
  salePackaging: SalePackaging
  unit: string
}

export const SalePackagingRow = ({
  canManage,
  onEdit,
  onRemove,
  onStatusChange,
  pendingStatus,
  salePackaging,
  unit,
}: SalePackagingRowProps) => {
  const formatCurrency = useFormatCurrency()
  const formatQuantity = useFormatQuantity()
  const { id, name, price, quantity } = salePackaging
  const isActive = pendingStatus ?? salePackaging.isActive

  return (
    <TableRow className={cn(!isActive && 'text-muted-foreground')}>
      <TableCell className='px-5 py-3.5 font-bold'>{name}</TableCell>
      <TableCell className='px-5'>{formatQuantity(quantity, unit)}</TableCell>
      <TableCell className='px-5 font-extrabold'>{formatCurrency(price)}</TableCell>
      <TableCell className='px-5'>
        {canManage ? (
          <span className='flex items-center gap-3'>
            <Switch
              aria-label={`Embalagem ${name} ativa`}
              checked={isActive}
              className={SWITCH_CLASS}
              disabled={pendingStatus !== undefined}
              onCheckedChange={(checked) => onStatusChange(id, checked)}
            />
            <span>{isActive ? 'Ativa' : INACTIVE_LABEL}</span>
          </span>
        ) : (
          <Badge
            className={isActive ? 'bg-success-soft text-success' : undefined}
            variant={isActive ? 'default' : 'outline'}
          >
            {isActive ? 'Ativa' : INACTIVE_LABEL}
          </Badge>
        )}
      </TableCell>
      {canManage ? (
        <TableCell className='px-5'>
          <span className='flex gap-2'>
            <Button
              aria-label={`Editar ${name}`}
              className={cn(ACTION_CLASS, 'text-muted-foreground')}
              onClick={(event) => onEdit(salePackaging, event.currentTarget)}
              size='sm'
              type='button'
              variant='outline'
            >
              <Icon className='size-3' name='pencil' /> Editar
            </Button>
            <Button
              aria-label={`Remover ${name}`}
              className={cn(
                ACTION_CLASS,
                'border-danger-border! text-danger hover:bg-danger-soft hover:text-danger',
              )}
              onClick={(event) => onRemove(salePackaging, event.currentTarget)}
              size='sm'
              type='button'
              variant='outline'
            >
              <Icon className='size-3' name='trash-2' /> Remover
            </Button>
          </span>
        </TableCell>
      ) : null}
    </TableRow>
  )
}
