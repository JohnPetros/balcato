import { Button } from '@/ui/shadcn/button'
import { Icon } from '@/ui/shared/widgets/components/icon'
import {
  useOutdatedDataWarning,
  type UseOutdatedDataWarningProps,
} from './use-outdated-data-warning'

export type OutdatedDataWarningProps = UseOutdatedDataWarningProps & {
  message: string
  onRetry: () => void
}

export const OutdatedDataWarning = ({
  message,
  updatedAt,
  timeZone,
  onRetry,
}: OutdatedDataWarningProps) => {
  const { lastUpdate } = useOutdatedDataWarning({ updatedAt, timeZone })

  return (
    <div
      role='status'
      className='flex items-start gap-3 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning md:items-center'
    >
      <Icon name='triangle-alert' className='mt-0.5 size-4 shrink-0 md:mt-0' />
      <div className='flex min-w-0 flex-1 flex-col items-start gap-2 md:flex-row md:items-center md:justify-between'>
        <p className='text-pretty'>
          {message}
          {lastUpdate ? ` Última atualização bem-sucedida ${lastUpdate}.` : null}
        </p>
        <Button
          variant='outline'
          className='h-11 bg-card font-bold md:h-8'
          onClick={onRetry}
        >
          Tentar novamente
        </Button>
      </div>
    </div>
  )
}
