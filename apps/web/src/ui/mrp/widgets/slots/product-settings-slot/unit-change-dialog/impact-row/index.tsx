export type ImpactRowItem = {
  id: string
  label: string
  nextQuantity: string
}

export type ImpactRowProps = {
  items?: readonly ImpactRowItem[]
  label: string
  value: number
}

export const ImpactRow = ({ items, label, value }: ImpactRowProps) => (
  <div className='grid gap-1.5 border-t border-border-soft pt-2 first:border-t-0 first:pt-0'>
    <div className='flex items-center justify-between gap-4'>
      <span className='text-muted-foreground'>{label}</span>
      <strong>{value}</strong>
    </div>
    {items ? (
      <ul
        aria-label={label}
        className='grid gap-1 border-l-2 border-border-soft pl-3 text-xs text-muted-foreground tabular-nums'
      >
        {items.map((item) => (
          <li key={item.id}>
            {item.label}{' '}
            <strong className='font-bold text-warning'>→ {item.nextQuantity}</strong>
          </li>
        ))}
      </ul>
    ) : null}
  </div>
)
