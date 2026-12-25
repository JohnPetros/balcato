import { Input } from '@/ui/shadcn/input'
import { Label } from '@/ui/shadcn/label'

import { AffixedInput } from '../../../affixed-input'

export type SalePackagingFieldProps = {
  accessibleLabel: string
  error?: string
  id: string
  label: string
  onChange: (value: string) => void
  placeholder?: string
  prefixText?: string
  suffixText?: string
  value: string
}

export const SalePackagingField = ({
  accessibleLabel,
  error,
  id,
  label,
  onChange,
  placeholder,
  prefixText,
  suffixText,
  value,
}: SalePackagingFieldProps) => {
  const inputProps = {
    'aria-describedby': error ? `${id}-error` : undefined,
    'aria-invalid': Boolean(error),
    'aria-label': accessibleLabel,
    id,
    placeholder,
    value,
  }

  return (
    <div className='grid min-w-0 content-start gap-1.5 *:has-aria-invalid:border-danger!'>
      <Label className='text-xs font-semibold text-muted-foreground' htmlFor={id}>
        {label}
      </Label>
      {prefixText || suffixText ? (
        <AffixedInput
          {...inputProps}
          inputMode='decimal'
          onChange={(event) => onChange(event.target.value)}
          prefixText={prefixText}
          suffixText={suffixText}
          type='text'
        />
      ) : (
        <Input
          {...inputProps}
          className='h-10 rounded-xl px-3 text-sm aria-invalid:border-danger!'
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {error ? (
        <span className='text-xs text-destructive' id={`${id}-error`}>
          {error}
        </span>
      ) : null}
    </div>
  )
}
