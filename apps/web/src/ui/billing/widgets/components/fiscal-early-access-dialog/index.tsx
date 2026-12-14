import { FISCAL_EARLY_ACCESS_DIALOG_COPY as COPY } from '@/ui/billing/constants/billing-copy'
import {
  BillingDialogLayout,
  type BillingDialogLayoutProps,
} from '@/ui/billing/widgets/components/billing-dialog-layout'
import { Dialog } from '@/ui/shadcn/dialog'
import { cn } from '@/ui/shared/lib/utils'

import { FiscalDialogFooter } from './fiscal-dialog-footer'
import { FiscalRequestForm } from './fiscal-request-form'
import { FiscalRequestResult } from './fiscal-request-result'
import {
  type UseFiscalEarlyAccessDialogParams,
  useFiscalEarlyAccessDialog,
} from './use-fiscal-early-access-dialog'

export type FiscalEarlyAccessDialogProps = UseFiscalEarlyAccessDialogParams & {
  finalFocus?: BillingDialogLayoutProps['finalFocus']
}

// The form fills the screen on mobile; a result is a centered card without the handle.
const FORM_CLASS_NAME =
  'sm:max-w-[min(520px,calc(100%-2rem))] max-sm:h-dvh max-sm:max-h-dvh max-sm:rounded-t-none max-sm:border-t-0 max-sm:[&>form>div:first-child]:hidden'
const RESULT_CLASS_NAME =
  'sm:max-w-[min(440px,calc(100%-2rem))] max-sm:top-1/2 max-sm:bottom-auto max-sm:left-1/2 max-sm:max-w-[calc(100%-2rem)] max-sm:-translate-x-1/2 max-sm:-translate-y-1/2 max-sm:rounded-2xl max-sm:border [&>form>div:first-child]:hidden'
const SENT_CLASS_NAME =
  '[&_[data-slot=dialog-header]>span:first-child]:bg-success-soft [&_[data-slot=dialog-header]>span:first-child]:text-success'
const ALREADY_SENT_CLASS_NAME =
  '[&_[data-slot=dialog-header]>span:first-child]:bg-info-soft [&_[data-slot=dialog-header]>span:first-child]:text-info [&>form>div:nth-child(3)]:p-0 [&_[data-slot=dialog-footer]]:border-t-0'
const RESULT_ICONS = { sent: 'circle-check', 'already-sent': 'info' } as const

export const FiscalEarlyAccessDialog = ({
  finalFocus,
  ...params
}: FiscalEarlyAccessDialogProps) => {
  const {
    view,
    title,
    description,
    resultRows,
    announcement,
    closeButtonRef,
    nfceIssuance,
    monthlySalesRange,
    whatsapp,
    comment,
    isSending,
    hasFailed,
    submitLabel,
    handleClose,
    handleOpenChange,
    handleSubmit,
  } = useFiscalEarlyAccessDialog(params)

  return (
    <Dialog disablePointerDismissal onOpenChange={handleOpenChange} open={params.open}>
      <BillingDialogLayout
        className={cn(
          view === 'form' ? FORM_CLASS_NAME : RESULT_CLASS_NAME,
          view === 'sent' && SENT_CLASS_NAME,
          view === 'already-sent' && ALREADY_SENT_CLASS_NAME,
        )}
        closeLabel={COPY.closeIconLabel}
        description={description}
        finalFocus={finalFocus}
        footer={
          <FiscalDialogFooter
            closeButtonRef={closeButtonRef}
            hasFailed={hasFailed}
            isResult={view !== 'form'}
            isSending={isSending}
            onClose={handleClose}
            submitLabel={submitLabel}
          />
        }
        icon={view === 'form' ? 'receipt-text' : RESULT_ICONS[view]}
        isBusy={isSending}
        onSubmit={handleSubmit}
        title={title}
      >
        <p className='sr-only' role='status'>
          {announcement}
        </p>
        {view === 'form' ? (
          <FiscalRequestForm
            comment={comment}
            hasFailed={hasFailed}
            isSending={isSending}
            monthlySalesRange={monthlySalesRange}
            nfceIssuance={nfceIssuance}
            whatsapp={whatsapp}
          />
        ) : null}
        {view === 'sent' ? <FiscalRequestResult rows={resultRows} /> : null}
      </BillingDialogLayout>
    </Dialog>
  )
}
