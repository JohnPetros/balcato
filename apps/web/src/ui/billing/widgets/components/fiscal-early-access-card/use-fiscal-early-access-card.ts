import { useRef, useState } from 'react'
import { BalcatoFiscalPlannedOffer } from '@balcato/core/billing/domain/structures'

import {
  describeFiscalOfferFacts,
  describeFiscalRequestOrigin,
} from '@/ui/billing/constants/billing-copy'
import { useFiscalEarlyAccessRequestQuery } from '@/ui/billing/hooks/use-fiscal-early-access-request-query'
import { useEstablishmentSettingsQuery } from '@/ui/identity/hooks/use-establishment-settings-query'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { useFormatDate } from '@/ui/shared/hooks/use-format-date'

export type FiscalEarlyAccessCardState = 'loading' | 'available' | 'sent' | 'failed'

type FiscalRequestQuery = ReturnType<typeof useFiscalEarlyAccessRequestQuery>

function describeState(
  fiscalEarlyAccessRequest: FiscalRequestQuery['fiscalEarlyAccessRequest'],
  fiscalEarlyAccessRequestError: FiscalRequestQuery['fiscalEarlyAccessRequestError'],
  isLoading: boolean,
): FiscalEarlyAccessCardState {
  if (isLoading) return 'loading'
  if (fiscalEarlyAccessRequest) return 'sent'
  if (fiscalEarlyAccessRequest === null) return 'available'

  return fiscalEarlyAccessRequestError ? 'failed' : 'loading'
}

// The date of a sent request is only right in the shop's time zone.
function useSentRequest(request: FiscalRequestQuery['fiscalEarlyAccessRequest']) {
  const { settings, isLoading } = useEstablishmentSettingsQuery({
    isEnabled: Boolean(request),
  })
  const formatDate = useFormatDate()
  const timeZone = settings?.establishment.timeZone
  if (!request) return { sentOrigin: '', timeZone, isLoadingTimeZone: false }

  const requestDay = formatDate(request.requestedAt, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  })

  return {
    sentOrigin: describeFiscalRequestOrigin(requestDay, request.requestedByName),
    timeZone,
    isLoadingTimeZone: isLoading,
  }
}

export function useFiscalEarlyAccessCard() {
  const {
    fiscalEarlyAccessRequest,
    fiscalEarlyAccessRequestError,
    isLoadingFiscalEarlyAccessRequest,
    refetchFiscalEarlyAccessRequest,
  } = useFiscalEarlyAccessRequestQuery()
  const { sentOrigin, timeZone, isLoadingTimeZone } = useSentRequest(
    fiscalEarlyAccessRequest,
  )
  const formatCurrency = useFormatCurrency()
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const regionRef = useRef<HTMLElement>(null)
  const requestButtonRef = useRef<HTMLButtonElement>(null)

  function handleOpenDialog() {
    setIsDialogOpen(true)
  }

  function handleCloseDialog() {
    setIsDialogOpen(false)
  }

  function handleRetry() {
    // The retry button leaves while checking, so the card keeps the focus.
    regionRef.current?.focus()
    void refetchFiscalEarlyAccessRequest()
  }

  // The button leaves the card once the request is sent, so the card takes the focus.
  function resolveFinalFocus() {
    return requestButtonRef.current ?? regionRef.current
  }

  return {
    state: describeState(
      fiscalEarlyAccessRequest,
      fiscalEarlyAccessRequestError,
      isLoadingFiscalEarlyAccessRequest || isLoadingTimeZone,
    ),
    facts: describeFiscalOfferFacts(
      BalcatoFiscalPlannedOffer.invoicesPerCycle.toLocaleString('pt-BR'),
      formatCurrency(BalcatoFiscalPlannedOffer.extraInvoicePrice),
    ),
    plannedPrice: formatCurrency(BalcatoFiscalPlannedOffer.plannedMonthlyPrice),
    sentOrigin,
    timeZone,
    isDialogOpen,
    regionRef,
    requestButtonRef,
    handleOpenDialog,
    handleCloseDialog,
    handleRetry,
    resolveFinalFocus,
  }
}
