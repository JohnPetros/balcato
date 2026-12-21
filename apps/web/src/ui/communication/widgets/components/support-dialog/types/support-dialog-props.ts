import type { RefObject } from 'react'

import type { Account } from '@balcato/core/identity/domain/entities'

export type SupportDialogProps = {
  account: Pick<Account, 'name' | 'email'>
  finalFocus?: RefObject<HTMLElement | null>
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}
