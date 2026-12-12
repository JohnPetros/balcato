import type { Ref } from 'react'

import { FISCAL_EARLY_ACCESS_CARD_COPY as COPY } from '@/ui/billing/constants/billing-copy'
import { Button } from '@/ui/shadcn/button'
import { cn } from '@/ui/shared/lib/utils'
import { Icon } from '@/ui/shared/widgets/components/icon'

import type { FiscalEarlyAccessCardState } from '../use-fiscal-early-access-card'

export type FiscalRequestStatusProps = {
  state: FiscalEarlyAccessCardState
  sentOrigin: string
  requestButtonRef: Ref<HTMLButtonElement>
  onRequest: () => void
  onRetry: () => void
}

export const FiscalRequestStatus = ({
  requestButtonRef,
  sentOrigin,
  state,
  onRequest,
  onRetry,
}: FiscalRequestStatusProps) => {
  if (state === 'loading') {
    return (
      <div
        aria-busy='true'
        className='flex min-h-[67px] items-center justify-center gap-[7px] @3xl:min-h-10'
        role='status'
      >
        <Icon className='size-3.5 animate-spin' name='loader' />
        {COPY.checkingLabel}
      </div>
    )
  }
  if (state === 'sent') {
    return (
      <div
        className='flex flex-col items-start gap-1 text-left @3xl:items-end @3xl:text-right'
        role='status'
      >
        <span className='inline-flex items-center gap-1.5 rounded-full bg-success-soft px-[11px] py-[5px] font-extrabold text-success'>
          <Icon className='size-3.5' name='circle-check' />
          {COPY.sentLabel}
        </span>
        <span className='font-bold text-foreground'>{sentOrigin}</span>
        <span>{COPY.contactMessage}</span>
      </div>
    )
  }
  const hasFailed = state === 'failed'

  return (
    <>
      <Button
        className='h-11 w-full gap-[7px] rounded-[10px] bg-card px-4 text-[13px] font-bold text-foreground @3xl:h-10 @3xl:w-auto'
        onClick={hasFailed ? onRetry : onRequest}
        ref={hasFailed ? undefined : requestButtonRef}
        type='button'
        variant='outline'
      >
        {/* Mirrored, the retry icon turns clockwise as drawn. */}
        <Icon
          className={cn('size-3.5', hasFailed && '-scale-x-100')}
          name={hasFailed ? 'rotate-ccw' : 'send'}
        />
        {hasFailed ? COPY.retryCheckLabel : COPY.requestLabel}
      </Button>
      <p className='leading-[1.4]' role={hasFailed ? 'status' : undefined}>
        {hasFailed ? COPY.checkFailedMessage : COPY.requestHint}
      </p>
    </>
  )
}
