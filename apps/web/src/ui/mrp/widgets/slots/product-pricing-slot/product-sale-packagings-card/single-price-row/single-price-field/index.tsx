import type { KeyboardEvent } from 'react'

import { Input } from '@/ui/shadcn/input'

export type SinglePriceFieldProps = {
  error?: string
  errorId: string
  isSaving: boolean
  label: string
  onBlur: () => void
  onChange: (value: string) => void
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void
  value: string
}

export const SinglePriceField = ({
  error,
  errorId,
  isSaving,
  label,
  onBlur,
  onChange,
  onKeyDown,
  value,
}: SinglePriceFieldProps) => (
  <div className='grid gap-1'>
    <div className='flex h-11 w-full items-center overflow-hidden rounded-lg border border-border sm:w-50'>
      <span className='flex h-full shrink-0 items-center bg-muted px-3 text-sm font-extrabold text-muted-foreground'>
        R$
      </span>
      <Input
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        aria-label={label}
        className='h-full rounded-none border-0 font-bold'
        disabled={isSaving}
        inputMode='decimal'
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder='0,00'
        value={value}
      />
    </div>
    {error ? (
      <p className='text-xs text-danger' id={errorId} role='alert'>
        {error}
      </p>
    ) : null}
  </div>
)
