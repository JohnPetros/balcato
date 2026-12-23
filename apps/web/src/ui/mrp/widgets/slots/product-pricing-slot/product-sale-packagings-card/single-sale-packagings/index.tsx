import type { SalePackaging } from '@balcato/core/mrp/domain/entities'

import { PackagingsNote } from '../packagings-note'
import { SalePackagingsEmptyState } from '../sale-packagings-empty-state'
import {
  SalePackagingsTable,
  type SalePackagingsTableProps,
} from '../sale-packagings-table'

export type SingleSalePackagingsProps = Omit<
  SalePackagingsTableProps,
  'label' | 'salePackagings'
> & {
  onAdd?: (target: HTMLElement) => void
  salePackagings: readonly SalePackaging[]
}

export const SingleSalePackagings = ({
  onAdd,
  salePackagings,
  ...tableProps
}: SingleSalePackagingsProps) => {
  if (salePackagings.length === 0) {
    return (
      <SalePackagingsEmptyState
        description='O produto só aparece no PDV depois de ter uma embalagem ativa, com nome, quantidade e preço.'
        onAdd={onAdd}
      />
    )
  }

  return (
    <>
      <SalePackagingsTable
        {...tableProps}
        label='Embalagens de venda'
        salePackagings={salePackagings}
      />
      {tableProps.canManage ? (
        <PackagingsNote>
          Só as embalagens ativas aparecem no PDV. Sem nenhuma ativa, o produto deixa de
          ser vendido até uma voltar a ficar ativa.
        </PackagingsNote>
      ) : null}
    </>
  )
}
