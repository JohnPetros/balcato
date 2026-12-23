import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import { Input } from '@/ui/shadcn/input'

import { DialogField } from '../dialog-field'
import type { SalePackagingFormValues } from '../use-sale-packaging-dialog'

const AFFIXED_CLASS =
  'flex overflow-hidden rounded-xl border bg-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 has-aria-invalid:border-danger!'
const AFFIX_CLASS =
  'grid min-w-14 place-items-center bg-muted px-3 text-sm font-extrabold text-muted-foreground'
const AFFIXED_INPUT_CLASS =
  'h-11 rounded-none border-0 shadow-none focus-visible:ring-0 aria-invalid:ring-0'

export type SalePackagingFieldsProps = {
  errors: FieldErrors<SalePackagingFormValues>
  register: UseFormRegister<SalePackagingFormValues>
  unit: string
}

export const SalePackagingFields = ({
  errors,
  register,
  unit,
}: SalePackagingFieldsProps) => {
  const getInputProps = (field: 'name' | 'quantity' | 'price') => ({
    ...register(field),
    'aria-describedby': errors[field] ? `sale-packaging-${field}-error` : undefined,
    'aria-invalid': Boolean(errors[field]),
    id: `sale-packaging-${field}`,
  })
  const getFieldProps = (field: 'name' | 'quantity' | 'price') => ({
    error: errors[field]?.message,
    htmlFor: `sale-packaging-${field}`,
  })

  return (
    <>
      <DialogField {...getFieldProps('name')} label='Nome'>
        <Input
          {...getInputProps('name')}
          autoFocus
          className='h-11 aria-invalid:border-danger!'
          placeholder='Ex.: Pack com 6'
        />
      </DialogField>
      <div className='grid items-start gap-4 sm:grid-cols-2'>
        <DialogField {...getFieldProps('quantity')} label='Quantidade'>
          <div className={AFFIXED_CLASS}>
            <Input
              {...getInputProps('quantity')}
              className={AFFIXED_INPUT_CLASS}
              data-focus-ring='delegated'
              inputMode='decimal'
              placeholder='0'
            />
            <span className={`${AFFIX_CLASS} border-l`}>{unit}</span>
          </div>
        </DialogField>
        <DialogField {...getFieldProps('price')} label='Preço de venda'>
          <div className={AFFIXED_CLASS}>
            <span className={`${AFFIX_CLASS} border-r`}>R$</span>
            <Input
              {...getInputProps('price')}
              className={AFFIXED_INPUT_CLASS}
              data-focus-ring='delegated'
              inputMode='decimal'
              placeholder='0,00'
            />
          </div>
        </DialogField>
      </div>
    </>
  )
}
