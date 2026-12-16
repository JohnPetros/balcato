import { Button } from '@/ui/shadcn/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/ui/shadcn/dialog'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { SupportEmailOption } from './support-email-option'
import { SupportWhatsappOption } from './support-whatsapp-option'
import type { SupportDialogProps } from './types/support-dialog-props'
import { useSupportDialog } from './use-support-dialog'

export type { SupportDialogProps } from './types/support-dialog-props'

export const SupportDialog = (props: SupportDialogProps) => {
  const { finalFocus, isOpen } = props
  const { copyStatus, email, whatsappUrl, handleCopyEmail, handleOpenChange } =
    useSupportDialog(props)

  return (
    <Dialog onOpenChange={handleOpenChange} open={isOpen}>
      <DialogContent
        className='flex max-h-[calc(100dvh-12px)] flex-col gap-0 rounded-2xl shadow-dialog sm:max-h-[calc(100dvh-48px)] sm:max-w-[min(480px,calc(100%-2rem))] max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:rounded-t-[20px] max-sm:border-x-0 max-sm:border-b-0'
        finalFocus={finalFocus}
        showCloseButton={false}
      >
        <div className='flex shrink-0 justify-center pt-2.5 sm:hidden'>
          <span aria-hidden='true' className='h-1 w-10 rounded-full bg-border' />
        </div>
        <DialogHeader className='flex shrink-0 flex-row items-start gap-3 border-b border-border-soft px-4 py-3.5 sm:gap-3.5 sm:px-6 sm:pt-6 sm:pb-4'>
          <span className='grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary sm:size-11'>
            <Icon className='size-5' name='life-buoy' />
          </span>
          <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <DialogTitle className='text-lg leading-[23px] font-extrabold text-foreground sm:text-xl sm:leading-[23px]'>
              Falar com o suporte
            </DialogTitle>
            <DialogDescription className='text-[13px] leading-[18px] font-medium sm:leading-[1.45]'>
              Escolha como prefere falar com a equipe Balcato.
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                aria-label='Fechar'
                className='-mt-1.5 -mr-1.5 size-11 shrink-0 rounded-lg text-muted-foreground sm:mt-0 sm:mr-0 sm:size-8 sm:border-border sm:bg-card'
                type='button'
                variant='ghost'
              />
            }
          >
            <Icon className='size-[18px] sm:size-4' name='x' />
          </DialogClose>
        </DialogHeader>
        <div className='flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-4 pt-4 pb-6 sm:gap-4 sm:px-6 sm:pt-5'>
          {whatsappUrl ? <SupportWhatsappOption url={whatsappUrl} /> : null}
          <SupportEmailOption
            copyStatus={copyStatus}
            email={email}
            onCopy={handleCopyEmail}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
