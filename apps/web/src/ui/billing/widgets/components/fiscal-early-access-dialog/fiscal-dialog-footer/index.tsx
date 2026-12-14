import type { Ref } from 'react'

import {
  FISCAL_EARLY_ACCESS_DIALOG_COPY as COPY,
  FISCAL_EARLY_ACCESS_RESULT_COPY,
} from '@/ui/billing/constants/billing-copy'
import { Button } from '@/ui/shadcn/button'
import { cn } from '@/ui/shared/lib/utils'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type FiscalDialogFooterProps = {
  isResult: boolean
  isSending: boolean
  hasFailed: boolean
  submitLabel: string
  closeButtonRef: Ref<HTMLButtonElement>
  onClose: () => void
}

export const FiscalDialogFooter = ({
  closeButtonRef,
  hasFailed,
  isResult,
  isSending,
  submitLabel,
  onClose,
}: FiscalDialogFooterProps) => {
  if (isResult) {
    return (
      <Button
        className='h-11 w-full rounded-[10px] px-5 text-sm font-bold shadow-primary sm:h-10 sm:w-auto sm:text-[13px]'
        onClick={onClose}
        ref={closeButtonRef}
        type='button'
      >
        {FISCAL_EARLY_ACCESS_RESULT_COPY.closeLabel}
      </Button>
    )
  }

  return (
    <div className='flex w-full gap-3 sm:w-auto'>
      <Button
        className='h-11 shrink-0 rounded-[10px] px-4 text-sm font-bold sm:h-10 sm:text-[13px]'
        disabled={isSending}
        onClick={onClose}
        type='button'
        variant='outline'
      >
        {COPY.cancelLabel}
      </Button>
      <Button
        className='h-11 flex-1 gap-[7px] rounded-[10px] px-4 text-sm font-bold shadow-primary sm:h-10 sm:flex-none sm:text-[13px]'
        disabled={isSending}
        focusableWhenDisabled
        type='submit'
      >
        <Icon
          className={cn('size-3.5', isSending && 'animate-spin')}
          name={isSending ? 'loader' : hasFailed ? 'refresh' : 'send'}
        />
        {submitLabel}
      </Button>
    </div>
  )
}
