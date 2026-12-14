import { FISCAL_EARLY_ACCESS_CARD_COPY as COPY } from '@/ui/billing/constants/billing-copy'
import { FiscalEarlyAccessDialog } from '@/ui/billing/widgets/components/fiscal-early-access-dialog'

import { FiscalOfferSummary } from './fiscal-offer-summary'
import { FiscalRequestStatus } from './fiscal-request-status'
import { useFiscalEarlyAccessCard } from './use-fiscal-early-access-card'

export const FiscalEarlyAccessCard = () => {
  const {
    state,
    facts,
    plannedPrice,
    sentOrigin,
    timeZone,
    isDialogOpen,
    regionRef,
    requestButtonRef,
    handleOpenDialog,
    handleCloseDialog,
    handleRetry,
    resolveFinalFocus,
  } = useFiscalEarlyAccessCard()

  return (
    <>
      <section
        aria-label={COPY.regionLabel}
        className='@container shrink-0 rounded-2xl border border-border bg-card shadow-card'
        ref={regionRef}
        tabIndex={-1}
      >
        <div className='flex flex-wrap items-start gap-3.5 p-[18px] @3xl:flex-nowrap @3xl:items-center @3xl:gap-[18px] @3xl:px-6 @3xl:py-5'>
          <FiscalOfferSummary
            facts={facts}
            isSent={state === 'sent'}
            plannedPrice={plannedPrice}
          />
          <div className='flex w-full flex-col gap-1.5 text-center text-xs font-semibold text-muted-foreground @3xl:w-[244px] @3xl:shrink-0 @3xl:items-end @3xl:text-right'>
            <FiscalRequestStatus
              onRequest={handleOpenDialog}
              onRetry={handleRetry}
              requestButtonRef={requestButtonRef}
              sentOrigin={sentOrigin}
              state={state}
            />
          </div>
        </div>
      </section>
      <FiscalEarlyAccessDialog
        finalFocus={resolveFinalFocus}
        onClose={handleCloseDialog}
        open={isDialogOpen}
        timeZone={timeZone}
      />
    </>
  )
}
