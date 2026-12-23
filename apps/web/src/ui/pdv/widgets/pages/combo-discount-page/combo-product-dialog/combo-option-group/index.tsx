import { RadioGroup, RadioGroupCardItem } from '@/ui/shadcn/radio-group'

export type ComboOption = {
  value: string
  name: string
  detail: string
}

export type ComboOptionGroupProps = {
  hint?: string
  id: string
  options: readonly ComboOption[]
  title: string
  value?: string
  onValueChange: (value: string) => void
}

export const ComboOptionGroup = ({
  hint,
  id,
  options,
  title,
  value,
  onValueChange,
}: ComboOptionGroupProps) => (
  <div className='space-y-2'>
    <div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
      <h4 className='text-sm font-extrabold' id={`${id}-title`}>
        {title}
      </h4>
      {hint ? (
        <p className='text-xs font-semibold text-muted-foreground' id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
    <RadioGroup
      aria-describedby={hint ? `${id}-hint` : undefined}
      aria-labelledby={`${id}-title`}
      aria-required
      className='grid-cols-2 sm:grid-cols-3'
      onValueChange={(nextValue) => onValueChange(String(nextValue))}
      value={value ?? null}
    >
      {options.map((option) => (
        <RadioGroupCardItem
          aria-describedby={`${id}-${option.value}-detail`}
          aria-labelledby={`${id}-${option.value}-name`}
          className='h-auto min-h-12 flex-col gap-0.5 px-2.5 py-2 text-center whitespace-normal'
          key={option.value}
          value={option.value}
        >
          <span className='font-extrabold break-words' id={`${id}-${option.value}-name`}>
            {option.name}
          </span>
          <span
            className='text-[11px] font-semibold text-muted-foreground'
            id={`${id}-${option.value}-detail`}
          >
            {option.detail}
          </span>
        </RadioGroupCardItem>
      ))}
    </RadioGroup>
  </div>
)
