import { type Ref, useId } from 'react'

import { FISCAL_EARLY_ACCESS_DIALOG_COPY as COPY } from '@/ui/billing/constants/billing-copy'
import { Input } from '@/ui/shadcn/input'
import { Label } from '@/ui/shadcn/label'
import { Textarea } from '@/ui/shadcn/textarea'

import { FiscalFieldError } from '../fiscal-field-error'

export type FiscalContactFieldsProps = {
  whatsapp: {
    value: string
    errorMessage?: string
    ref?: Ref<HTMLInputElement>
    onValueChange: (value: string) => void
  }
  comment: {
    value: string
    errorMessage?: string
    ref?: Ref<HTMLTextAreaElement>
    onValueChange: (value: string) => void
  }
  isDisabled: boolean
}

export const FiscalContactFields = ({
  comment,
  isDisabled,
  whatsapp,
}: FiscalContactFieldsProps) => {
  const whatsappId = useId()
  const whatsappHintId = useId()
  const whatsappErrorId = useId()
  const commentId = useId()
  const commentErrorId = useId()

  return (
    <>
      <div className='flex shrink-0 flex-col gap-2'>
        <Label className='mb-1 gap-1 text-[13px] font-semibold' htmlFor={whatsappId}>
          {COPY.whatsappLabel}
          <span className='text-muted-foreground'>{COPY.optionalSuffix}</span>
        </Label>
        <Input
          aria-describedby={
            whatsapp.errorMessage
              ? `${whatsappErrorId} ${whatsappHintId}`
              : whatsappHintId
          }
          aria-invalid={whatsapp.errorMessage ? true : undefined}
          autoComplete='tel-national'
          className='h-11 px-3.5 text-sm font-bold placeholder:font-semibold'
          disabled={isDisabled}
          id={whatsappId}
          inputMode='tel'
          onChange={(event) => whatsapp.onValueChange(event.target.value)}
          placeholder={COPY.whatsappPlaceholder}
          ref={whatsapp.ref}
          value={whatsapp.value}
        />
        <FiscalFieldError id={whatsappErrorId} message={whatsapp.errorMessage} />
        <p
          className='text-xs leading-[1.4] font-semibold text-muted-foreground'
          id={whatsappHintId}
        >
          {COPY.whatsappHint}
        </p>
      </div>
      <div className='flex shrink-0 flex-col gap-2'>
        <Label className='mb-1 gap-1 text-[13px] font-semibold' htmlFor={commentId}>
          {COPY.commentLabel}
          <span className='text-muted-foreground'>{COPY.optionalSuffix}</span>
        </Label>
        <Textarea
          aria-describedby={comment.errorMessage ? commentErrorId : undefined}
          aria-invalid={comment.errorMessage ? true : undefined}
          className='min-h-[76px] rounded-[10px] px-3.5 py-3 text-sm font-medium'
          data-focus-ring='delegated'
          disabled={isDisabled}
          id={commentId}
          onChange={(event) => comment.onValueChange(event.target.value)}
          placeholder={COPY.commentPlaceholder}
          ref={comment.ref}
          value={comment.value}
        />
        <FiscalFieldError id={commentErrorId} message={comment.errorMessage} />
      </div>
    </>
  )
}
