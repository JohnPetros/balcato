import type { SalePackaging } from '@balcato/core/mrp/domain/entities'

import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/ui/shadcn/table'

import { SalePackagingRow } from './sale-packaging-row'

const HEAD_CLASS =
  'px-5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'

export type SalePackagingsTableProps = {
  canManage: boolean
  label: string
  onEdit: (salePackaging: SalePackaging, target: HTMLElement) => void
  onRemove: (salePackaging: SalePackaging, target: HTMLElement) => void
  onStatusChange: (salePackagingId: string, isActive: boolean) => void
  pendingStatuses: Record<string, boolean>
  salePackagings: readonly SalePackaging[]
  unit: string
}

export const SalePackagingsTable = ({
  canManage,
  label,
  onEdit,
  onRemove,
  onStatusChange,
  pendingStatuses,
  salePackagings,
  unit,
}: SalePackagingsTableProps) => (
  <div className='overflow-hidden rounded-xl border border-border-soft'>
    <Table aria-label={label} className='min-w-[720px]'>
      <TableHeader>
        <TableRow className='bg-muted/70'>
          <TableHead className={HEAD_CLASS}>Nome</TableHead>
          <TableHead className={HEAD_CLASS}>Quantidade</TableHead>
          <TableHead className={HEAD_CLASS}>Preço</TableHead>
          <TableHead className={HEAD_CLASS}>Status</TableHead>
          {canManage ? <TableHead className={HEAD_CLASS}>Ações</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {salePackagings.map((salePackaging) => (
          <SalePackagingRow
            canManage={canManage}
            key={salePackaging.id}
            onEdit={onEdit}
            onRemove={onRemove}
            onStatusChange={onStatusChange}
            pendingStatus={pendingStatuses[salePackaging.id]}
            salePackaging={salePackaging}
            unit={unit}
          />
        ))}
      </TableBody>
    </Table>
  </div>
)
