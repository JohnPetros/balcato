import { useEffect, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  type FieldErrors,
  type RefCallBack,
  useController,
  useForm,
} from 'react-hook-form'
import { BalcatoFiscalPlannedOffer } from '@balcato/core/billing/domain/structures'
import type { FiscalEarlyAccessRequestSummary } from '@balcato/core/billing/domain/structures'
import { fiscalEarlyAccessFormSchema } from '@balcato/validation'
import type { z } from 'zod'

import {
  FISCAL_EARLY_ACCESS_DIALOG_COPY,
  FISCAL_EARLY_ACCESS_RESULT_COPY,
  FISCAL_MONTHLY_SALES_RANGE_LABELS,
  FISCAL_NFCE_ISSUANCE_LABELS,
  describeFiscalDialogDescription,
  describeFiscalRequestAlreadySent,
  describeFiscalRequestSentAt,
} from '@/ui/billing/constants/billing-copy'
import { useRequestFiscalEarlyAccessAction } from '@/ui/billing/hooks/use-request-fiscal-early-access-action'
import { maskPhone } from '@/ui/billing/utils/billing-input-masks'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { useFormatDate } from '@/ui/shared/hooks/use-format-date'

export type FiscalEarlyAccessFormInput = z.input<typeof fiscalEarlyAccessFormSchema>
export type FiscalEarlyAccessFormValues = z.output<typeof fiscalEarlyAccessFormSchema>

export type UseFiscalEarlyAccessDialogParams = {
  open: boolean
  // The shop's time zone, used for the date of the request.
  timeZone?: string
  onClose: () => void
}

type FiscalEarlyAccessResult = {
  request: FiscalEarlyAccessRequestSummary
  created: boolean
  values: FiscalEarlyAccessFormValues
}

const EMPTY_FORM: FiscalEarlyAccessFormInput = {
  nfceIssuance: '',
  monthlySalesRange: '',
  whatsapp: '',
  comment: '',
}

// In the order the fields appear, so the focus goes to the first invalid one.
const FIELD_NAMES = ['nfceIssuance', 'monthlySalesRange', 'whatsapp', 'comment'] as const

function describeResultRows(result: FiscalEarlyAccessResult, requestDay: string) {
  const copy = FISCAL_EARLY_ACCESS_RESULT_COPY
  const { request, values } = result
  const rows = [
    {
      label: copy.sentAtLabel,
      value: describeFiscalRequestSentAt(requestDay, request.requestedByName),
    },
    {
      label: copy.nfceIssuanceLabel,
      value: FISCAL_NFCE_ISSUANCE_LABELS[values.nfceIssuance],
    },
    {
      label: copy.monthlySalesRangeLabel,
      value: FISCAL_MONTHLY_SALES_RANGE_LABELS[values.monthlySalesRange],
    },
  ]
  if (!values.whatsapp) return rows

  return [...rows, { label: copy.whatsappLabel, value: maskPhone(values.whatsapp) }]
}

function describePresentation(
  result: FiscalEarlyAccessResult | null,
  plannedMonthlyPrice: string,
  requestDay: string,
) {
  if (!result) {
    return {
      view: 'form' as const,
      title: FISCAL_EARLY_ACCESS_DIALOG_COPY.title,
      description: describeFiscalDialogDescription(plannedMonthlyPrice),
      resultRows: [],
    }
  }
  if (!result.created) {
    return {
      view: 'already-sent' as const,
      title: FISCAL_EARLY_ACCESS_RESULT_COPY.alreadySentTitle,
      description: describeFiscalRequestAlreadySent(
        requestDay,
        result.request.requestedByName,
      ),
      resultRows: [],
    }
  }

  return {
    view: 'sent' as const,
    title: FISCAL_EARLY_ACCESS_RESULT_COPY.sentTitle,
    description: FISCAL_EARLY_ACCESS_RESULT_COPY.sentDescription,
    resultRows: describeResultRows(result, requestDay),
  }
}

function useResultPresentation(
  result: FiscalEarlyAccessResult | null,
  timeZone?: string,
) {
  const formatCurrency = useFormatCurrency()
  const formatDate = useFormatDate()
  const requestDay = result
    ? formatDate(result.request.requestedAt, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone,
      })
    : ''
  const presentation = describePresentation(
    result,
    formatCurrency(BalcatoFiscalPlannedOffer.plannedMonthlyPrice),
    requestDay,
  )
  const [announcement, setAnnouncement] = useState('')
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // The send button leaves with the form, so the focus moves to the result's action.
  useEffect(() => {
    if (presentation.view === 'form') {
      setAnnouncement('')
      return
    }

    closeButtonRef.current?.focus()
    setAnnouncement(`${presentation.title}. ${presentation.description}`)
  }, [presentation.view, presentation.title, presentation.description])

  return { ...presentation, announcement, closeButtonRef }
}

type ControlledField = {
  field: {
    ref: RefCallBack
    value?: string
    onChange: (value: string) => void
  }
  fieldState: { error?: { message?: string } }
}

function describeField({ field, fieldState }: ControlledField) {
  return {
    ref: field.ref,
    value: field.value ?? '',
    errorMessage: fieldState.error?.message,
    onValueChange: field.onChange,
  }
}

function useFiscalRequestFields() {
  const { control, reset, setFocus, handleSubmit } = useForm<
    FiscalEarlyAccessFormInput,
    unknown,
    FiscalEarlyAccessFormValues
  >({
    resolver: zodResolver(fiscalEarlyAccessFormSchema),
    defaultValues: EMPTY_FORM,
    shouldFocusError: false,
  })
  const nfceIssuance = useController({ control, name: 'nfceIssuance' })
  const monthlySalesRange = useController({ control, name: 'monthlySalesRange' })
  const whatsapp = useController({ control, name: 'whatsapp' })
  const comment = useController({ control, name: 'comment' })

  function handleWhatsappChange(value: string) {
    whatsapp.field.onChange(maskPhone(value))
  }

  function handleInvalidSubmit(errors: FieldErrors<FiscalEarlyAccessFormInput>) {
    const firstInvalidField = FIELD_NAMES.find((name) => errors[name])
    if (firstInvalidField) setFocus(firstInvalidField)
  }

  return {
    fields: {
      nfceIssuance: describeField(nfceIssuance),
      monthlySalesRange: describeField(monthlySalesRange),
      whatsapp: {
        ...describeField(whatsapp),
        onValueChange: handleWhatsappChange,
      },
      comment: describeField(comment),
    },
    reset,
    handleSubmit,
    handleInvalidSubmit,
  }
}

function describeSubmitLabel(isSending: boolean, hasError: boolean) {
  if (isSending) return FISCAL_EARLY_ACCESS_DIALOG_COPY.submittingLabel

  return hasError
    ? FISCAL_EARLY_ACCESS_DIALOG_COPY.retryLabel
    : FISCAL_EARLY_ACCESS_DIALOG_COPY.submitLabel
}

export function useFiscalEarlyAccessDialog({
  open,
  timeZone,
  onClose,
}: UseFiscalEarlyAccessDialogParams) {
  const {
    requestFiscalEarlyAccess,
    requestFiscalEarlyAccessError,
    isRequestingFiscalEarlyAccess,
    resetRequestFiscalEarlyAccess,
  } = useRequestFiscalEarlyAccessAction()
  const {
    fields,
    reset,
    handleSubmit: submitForm,
    handleInvalidSubmit,
  } = useFiscalRequestFields()
  const [result, setResult] = useState<FiscalEarlyAccessResult | null>(null)
  const presentation = useResultPresentation(result, timeZone)
  // Two submits can pass validation before the pending state reaches the screen.
  const isSendingRef = useRef(false)

  useEffect(() => {
    if (!open) return

    reset(EMPTY_FORM)
    resetRequestFiscalEarlyAccess()
    setResult(null)
  }, [open, reset, resetRequestFiscalEarlyAccess])

  function handleClose() {
    if (isRequestingFiscalEarlyAccess) return

    onClose()
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) handleClose()
  }

  async function handleValidSubmit(values: FiscalEarlyAccessFormValues) {
    if (isSendingRef.current) return
    isSendingRef.current = true

    try {
      const { request, created } = await requestFiscalEarlyAccess(values)
      setResult({ request, created, values })
    } catch {
      // The failure stays in the dialog through `requestFiscalEarlyAccessError`.
      return
    } finally {
      isSendingRef.current = false
    }
  }

  const hasError = Boolean(requestFiscalEarlyAccessError)

  return {
    ...presentation,
    ...fields,
    isSending: isRequestingFiscalEarlyAccess,
    hasFailed: hasError && !isRequestingFiscalEarlyAccess,
    submitLabel: describeSubmitLabel(isRequestingFiscalEarlyAccess, hasError),
    handleClose,
    handleOpenChange,
    handleSubmit: submitForm(handleValidSubmit, handleInvalidSubmit),
  }
}
