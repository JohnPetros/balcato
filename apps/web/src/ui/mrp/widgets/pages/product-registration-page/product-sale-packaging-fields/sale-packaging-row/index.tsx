import type { ProductUnit } from '@balcato/core/mrp/domain/structures'

import { Button } from '@/ui/shadcn/button'
import { Icon } from '@/ui/shared/widgets/components/icon'

import type {
  SalePackagingDraft,
  SalePackagingFieldErrors,
} from '../../use-product-registration-page'
import { getRemoveSalePackagingButtonId } from '../../use-sale-packaging-fields'
import { SalePackagingField } from './sale-packaging-field'

const ROW_CLASS =
  'relative grid min-w-0 gap-2.5 rounded-xl border border-border/60 p-2.5 sm:grid-cols-[minmax(0,1fr)_12.5rem_12.5rem_auto] sm:gap-2 sm:rounded-none sm:border-0 sm:p-0'
const ROW_TITLE_CLASS = 'flex min-h-11 items-center text-xs font-extrabold sm:hidden'
const REMOVE_BUTTON_CLASS =
  'absolute right-2.5 top-2.5 size-11 text-muted-foreground hover:text-foreground sm:static sm:mt-5 sm:self-start'

export type SalePackagingRowProps = {
  errors?: SalePackagingFieldErrors
  index: number
  onChange: (rowId: string, changes: Partial<SalePackagingDraft>) => void
  onRemove: (rowId: string) => void
  salePackaging: SalePackagingDraft
  unit: ProductUnit
}

export const SalePackagingRow = ({
  errors,
  index,
  onChange,
  onRemove,
  salePackaging,
  unit,
}: SalePackagingRowProps) => {
  const number = index + 1
  const getFieldProps = (field: keyof SalePackagingFieldErrors) => ({
    error: errors?.[field],
    id: `product-${salePackaging.id}-${field}`,
    onChange: (value: string) => onChange(salePackaging.id, { [field]: value }),
    value: salePackaging[field],
  })

  return (
    <fieldset className={ROW_CLASS}>
      <legend className='sr-only'>Embalagem {number}</legend>
      <span aria-hidden='true' className={ROW_TITLE_CLASS}>
        Embalagem {number}
      </span>
      <SalePackagingField
        {...getFieldProps('name')}
        accessibleLabel={`Nome da embalagem ${number}`}
        label='Nome'
        placeholder={index === 0 ? 'Ex: Unidade' : 'Ex: Pacote com 6'}
      />
      <SalePackagingField
        {...getFieldProps('quantity')}
        accessibleLabel={`Quantidade da embalagem ${number}`}
        label='Quantidade'
        placeholder='0'
        suffixText={unit}
      />
      <SalePackagingField
        {...getFieldProps('price')}
        accessibleLabel={`Preço da embalagem ${number}`}
        label='Preço'
        placeholder='0,00'
        prefixText='R$'
      />
      <Button
        aria-label={`Remover embalagem ${number}`}
        className={REMOVE_BUTTON_CLASS}
        id={getRemoveSalePackagingButtonId(salePackaging.id)}
        onClick={() => onRemove(salePackaging.id)}
        size='icon'
        type='button'
        variant='outline'
      >
        <Icon className='size-4' name='trash-2' />
      </Button>
    </fieldset>
  )
}
