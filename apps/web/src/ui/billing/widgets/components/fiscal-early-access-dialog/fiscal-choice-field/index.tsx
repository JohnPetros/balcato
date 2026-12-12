import { type Ref, useId } from 'react'

import { RadioGroup, RadioGroupCardItem } from '@/ui/shadcn/radio-group'
import { cn } from '@/ui/shared/lib/utils'

import { FiscalFieldError } from '../fiscal-field-error'

export type FiscalChoiceFieldProps = {
  label: string
  options: readonly { value: string; label: string }[]
  value: string
  errorMessage?: string
  isDisabled: boolean
  inputRef?: Ref<HTMLSpanElement>
  onValueChange: (value: string) => void
}

export const FiscalChoiceField = ({
  errorMessage,
  inputRef,
  isDisabled,
  label,
  options,
  value,
  onValueChange,
}: FiscalChoiceFieldProps) => {
  const labelId = useId()
  const errorId = useId()

  return (
    <div className='flex shrink-0 flex-col gap-2'>
      <p
        className={cn(
          'mb-1 text-[13px] font-semibold',
          errorMessage ? 'text-danger' : 'text-foreground',
        )}
        id={labelId}
      >
        {label}
      </p>
      <RadioGroup
        aria-describedby={errorMessage ? errorId : undefined}
        aria-invalid={errorMessage ? true : undefined}
        aria-labelledby={labelId}
        aria-required='true'
        className='grid-cols-2'
        disabled={isDisabled}
        onValueChange={(nextValue) => onValueChange(String(nextValue))}
        value={value}
      >
        {options.map((option, index) => (
          <RadioGroupCardItem
            className='group/choice h-auto min-h-11 justify-start gap-2.5 px-3 py-[9px] text-left text-[13px] leading-[1.3] font-semibold whitespace-normal data-checked:border-primary! data-checked:font-bold data-checked:text-foreground data-checked:ring-0 data-disabled:cursor-not-allowed data-disabled:opacity-55 sm:min-h-10'
            key={option.value}
            ref={index === 0 ? inputRef : undefined}
            value={option.value}
          >
            <span
              aria-hidden='true'
              className={cn(
                'size-4 shrink-0 rounded-full border-[1.5px] bg-card group-data-checked/choice:border-[5px] group-data-checked/choice:border-primary!',
                errorMessage ? 'border-danger!' : 'border-muted-foreground!',
              )}
            />
            {option.label}
          </RadioGroupCardItem>
        ))}
      </RadioGroup>
      <FiscalFieldError id={errorId} message={errorMessage} />
    </div>
  )
}
