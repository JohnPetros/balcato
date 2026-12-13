import { Icon } from '@/ui/shared/widgets/components/icon'

export type FiscalFieldErrorProps = {
  id: string
  message?: string
}

export const FiscalFieldError = ({ id, message }: FiscalFieldErrorProps) => {
  if (!message) return null

  return (
    <p
      className='flex items-center gap-1.5 text-xs font-bold text-danger'
      id={id}
      role='alert'
    >
      <Icon className='size-3.5 shrink-0' name='info' />
      {message}
    </p>
  )
}
