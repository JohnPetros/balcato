import { Skeleton } from '@/ui/shadcn/skeleton'
import { Icon } from '@/ui/shared/widgets/components/icon'

import {
  useDashboardUpdateStatus,
  type UseDashboardUpdateStatusProps,
} from './use-dashboard-update-status'

export type DashboardUpdateStatusProps = UseDashboardUpdateStatusProps

export const DashboardUpdateStatus = (props: DashboardUpdateStatusProps) => {
  const { status, label } = useDashboardUpdateStatus(props)

  if (status === 'loading') {
    return (
      <div aria-hidden='true' className='mt-2 flex h-4 items-center'>
        <Skeleton className='h-3 w-37.5 bg-border' />
      </div>
    )
  }

  return (
    <p className='mt-2 flex h-4 items-center gap-1.5 text-xs text-muted-foreground'>
      {status === 'updated' ? (
        <>
          <Icon name='circle-check' className='size-3.5 text-success' />
          {label}
        </>
      ) : (
        'Ainda não atualizado'
      )}
    </p>
  )
}
