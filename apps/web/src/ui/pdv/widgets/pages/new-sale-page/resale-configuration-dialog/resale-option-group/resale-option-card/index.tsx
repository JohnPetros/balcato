import { RadioGroupCardItem } from '@/ui/shadcn/radio-group'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { cn } from '@/ui/shared/lib/utils'

export type ResaleOption = {
  value: string
  name: string
  detail: string
  price?: string
  status?: string
  isDisabled: boolean
}

export type ResaleOptionCardProps = {
  idPrefix: string
  isSelected: boolean
  option: ResaleOption
}

export const ResaleOptionCard = ({
  idPrefix,
  isSelected,
  option,
}: ResaleOptionCardProps) => {
  const nameId = `${idPrefix}-${option.value}-name`
  const detailsId = `${idPrefix}-${option.value}-details`

  return (
    <RadioGroupCardItem
      aria-describedby={detailsId}
      aria-labelledby={nameId}
      className='h-auto min-h-24 flex-col items-stretch justify-start gap-0.5 rounded-xl p-3 text-left text-sm whitespace-normal data-checked:border-primary! data-checked:text-foreground data-checked:ring-1 data-disabled:cursor-not-allowed data-disabled:bg-muted data-disabled:text-muted-foreground data-disabled:hover:border-border'
      disabled={option.isDisabled}
      value={option.value}
    >
      <span className='flex items-start justify-between gap-2'>
        <span
          className={cn(
            'min-w-0 font-extrabold break-words',
            isSelected && 'text-primary',
          )}
          id={nameId}
        >
          {option.name}
        </span>
        {option.isDisabled ? (
          <Icon className='size-4 shrink-0 text-danger' name='circle-off' />
        ) : isSelected ? (
          <span className='grid size-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground'>
            <Icon className='size-3' name='check' />
          </span>
        ) : (
          <span
            aria-hidden='true'
            className='size-4 shrink-0 rounded-full border border-muted-foreground!'
          />
        )}
      </span>
      <span className='flex flex-col gap-0.5' id={detailsId}>
        <span className='text-xs font-medium text-muted-foreground'>{option.detail}</span>
        {option.price ? (
          <span className={cn('font-extrabold', isSelected && 'text-primary')}>
            {option.price}
          </span>
        ) : null}
        {option.status ? (
          <span
            className={cn(
              'flex items-center gap-1 text-xs font-bold',
              option.isDisabled ? 'text-danger' : 'text-success',
            )}
          >
            {option.isDisabled ? null : (
              <Icon className='size-3 shrink-0' name='package' />
            )}
            {option.status}
          </span>
        ) : null}
      </span>
    </RadioGroupCardItem>
  )
}
