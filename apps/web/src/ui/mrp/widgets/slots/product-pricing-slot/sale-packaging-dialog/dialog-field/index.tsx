import type { ReactNode } from 'react'

import { Label } from '@/ui/shadcn/label'

export type DialogFieldProps = {
  children: ReactNode
  error?: string
  htmlFor: string
  label: string
}

// The input points at `<htmlFor>-error` while the field has an error.
export const DialogField = ({ children, error, htmlFor, label }: DialogFieldProps) => (
  <div className='grid gap-2'>
    <Label className='font-bold' htmlFor={htmlFor}>
      {label}
    </Label>
    {children}
    {error ? (
      <span
        className='text-sm font-semibold text-destructive'
        id={`${htmlFor}-error`}
        role='alert'
      >
        {error}
      </span>
    ) : null}
  </div>
)
