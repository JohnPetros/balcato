import { useState } from 'react'

import { SUPPORT_CONTACT } from '@/constants/support-contact'

import type { SupportDialogProps } from './types/support-dialog-props'

export type CopyStatus = 'idle' | 'copied' | 'failed'

export function useSupportDialog({
  account,
  onOpenChange,
}: Pick<SupportDialogProps, 'account' | 'onOpenChange'>) {
  const [copyStatus, setCopyStatus] = useState<CopyStatus>('idle')
  const { email, whatsappNumber } = SUPPORT_CONTACT
  const whatsappUrl = whatsappNumber ? createWhatsappUrl(whatsappNumber) : null

  function createWhatsappUrl(number: string) {
    const message = `Olá! Preciso de ajuda com o Balcato.\n\nNome: ${account.name}\nE-mail: ${account.email}`
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
  }

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(email)
      setCopyStatus('copied')
    } catch {
      // The email option shows the failure inline.
      setCopyStatus('failed')
    }
  }

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen) setCopyStatus('idle')
    onOpenChange(isOpen)
  }

  return { copyStatus, email, whatsappUrl, handleCopyEmail, handleOpenChange }
}
