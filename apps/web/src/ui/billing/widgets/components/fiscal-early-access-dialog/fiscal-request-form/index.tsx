import {
  FISCAL_EARLY_ACCESS_DIALOG_COPY as COPY,
  FISCAL_MONTHLY_SALES_RANGE_LABELS,
  FISCAL_MONTHLY_SALES_RANGE_OPTIONS,
  FISCAL_NFCE_ISSUANCE_LABELS,
  FISCAL_NFCE_ISSUANCE_OPTIONS,
} from '@/ui/billing/constants/billing-copy'
import { Alert, AlertDescription } from '@/ui/shadcn/alert'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { FiscalChoiceField, type FiscalChoiceFieldProps } from '../fiscal-choice-field'
import {
  FiscalContactFields,
  type FiscalContactFieldsProps,
} from '../fiscal-contact-fields'

type ChoiceAnswer = Pick<
  FiscalChoiceFieldProps,
  'value' | 'errorMessage' | 'onValueChange'
> & { ref: FiscalChoiceFieldProps['inputRef'] }

export type FiscalRequestFormProps = {
  nfceIssuance: ChoiceAnswer
  monthlySalesRange: ChoiceAnswer
  whatsapp: FiscalContactFieldsProps['whatsapp']
  comment: FiscalContactFieldsProps['comment']
  isSending: boolean
  hasFailed: boolean
}

const NFCE_OPTIONS = FISCAL_NFCE_ISSUANCE_OPTIONS.map((value) => ({
  value,
  label: FISCAL_NFCE_ISSUANCE_LABELS[value],
}))
const SALES_RANGE_OPTIONS = FISCAL_MONTHLY_SALES_RANGE_OPTIONS.map((value) => ({
  value,
  label: FISCAL_MONTHLY_SALES_RANGE_LABELS[value],
}))

// Stable across renders, so it runs only when the failure appears.
function revealFailure(element: HTMLDivElement | null) {
  element?.scrollIntoView?.({ block: 'nearest' })
}

export const FiscalRequestForm = ({
  comment,
  hasFailed,
  isSending,
  monthlySalesRange,
  nfceIssuance,
  whatsapp,
}: FiscalRequestFormProps) => {
  return (
    <>
      {hasFailed ? (
        <Alert
          className='flex shrink-0 items-start gap-2.5 rounded-xl border-danger-border! bg-danger-bg px-3.5 py-3 text-danger'
          ref={revealFailure}
        >
          <Icon className='mt-px size-4 shrink-0' name='triangle-alert' />
          <AlertDescription className='text-[13px] leading-[1.4] font-semibold text-wrap text-foreground'>
            <strong className='font-extrabold text-danger'>{COPY.failureTitle}</strong>{' '}
            {COPY.failureDescription}
          </AlertDescription>
        </Alert>
      ) : null}
      <FiscalChoiceField
        errorMessage={nfceIssuance.errorMessage}
        inputRef={nfceIssuance.ref}
        isDisabled={isSending}
        label={COPY.nfceIssuanceQuestion}
        onValueChange={nfceIssuance.onValueChange}
        options={NFCE_OPTIONS}
        value={nfceIssuance.value}
      />
      <FiscalChoiceField
        errorMessage={monthlySalesRange.errorMessage}
        inputRef={monthlySalesRange.ref}
        isDisabled={isSending}
        label={COPY.monthlySalesRangeQuestion}
        onValueChange={monthlySalesRange.onValueChange}
        options={SALES_RANGE_OPTIONS}
        value={monthlySalesRange.value}
      />
      <FiscalContactFields comment={comment} isDisabled={isSending} whatsapp={whatsapp} />
    </>
  )
}
