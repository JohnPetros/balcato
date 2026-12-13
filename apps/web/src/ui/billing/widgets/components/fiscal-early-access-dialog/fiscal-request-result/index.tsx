export type FiscalRequestResultProps = {
  rows: readonly { label: string; value: string }[]
}

export const FiscalRequestResult = ({ rows }: FiscalRequestResultProps) => {
  return (
    <dl className='flex shrink-0 flex-col gap-2.5 text-[13px]'>
      {rows.map((row) => (
        <div
          className='flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4'
          key={row.label}
        >
          <dt className='text-xs font-semibold text-muted-foreground sm:text-[13px]'>
            {row.label}
          </dt>
          <dd className='font-bold text-foreground sm:text-right'>{row.value}</dd>
        </div>
      ))}
    </dl>
  )
}
