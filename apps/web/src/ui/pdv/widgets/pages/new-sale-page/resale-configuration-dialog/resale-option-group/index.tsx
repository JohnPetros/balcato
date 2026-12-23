import { RadioGroup } from '@/ui/shadcn/radio-group'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { type ResaleOption, ResaleOptionCard } from './resale-option-card'

export type ResaleOptionGroupProps = {
  id: string
  meta: string
  options: readonly ResaleOption[]
  /** Shown instead of the options while there is nothing to choose from. */
  placeholder?: string
  title: string
  value?: string
  onValueChange: (value: string) => void
}

export const ResaleOptionGroup = ({
  id,
  meta,
  options,
  placeholder,
  title,
  value,
  onValueChange,
}: ResaleOptionGroupProps) => (
  <div>
    <div className='flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1'>
      <h3 className='text-sm font-extrabold' id={`${id}-title`}>
        {title}
      </h3>
      <span className='text-xs font-medium text-muted-foreground'>{meta}</span>
    </div>
    {options.length > 0 ? (
      <RadioGroup
        aria-labelledby={`${id}-title`}
        aria-required
        className='mt-2 grid-cols-[repeat(auto-fit,minmax(160px,1fr))]'
        onValueChange={(nextValue) => onValueChange(String(nextValue))}
        value={value ?? null}
      >
        {options.map((option) => (
          <ResaleOptionCard
            idPrefix={id}
            isSelected={option.value === value}
            key={option.value}
            option={option}
          />
        ))}
      </RadioGroup>
    ) : (
      <p className='mt-2 flex items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs font-medium text-muted-foreground'>
        <Icon className='size-4 shrink-0' name='package' />
        {placeholder}
      </p>
    )}
  </div>
)
