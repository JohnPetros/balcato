import { useRef, useState } from 'react'

import { UserProfile } from '@balcato/core/identity/domain/structures'

import type { UserMenuProps } from './types/user-menu-props'

export function useUserMenu({ account, onLogout }: UserMenuProps) {
  const [isSupportOpen, setIsSupportOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const isManager = account.profile === UserProfile.Manager
  const profileLabel = isManager ? 'Gerente' : 'Operador'

  function handleLogout() {
    void onLogout()
  }

  function handleSupportOpenChange(isOpen: boolean) {
    setIsSupportOpen(isOpen)
  }

  return {
    isManager,
    isSupportOpen,
    profileLabel,
    triggerRef,
    handleLogout,
    handleSupportOpenChange,
  }
}
