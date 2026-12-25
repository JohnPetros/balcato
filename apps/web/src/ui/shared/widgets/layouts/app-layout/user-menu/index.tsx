import { SupportDialog } from '@/ui/communication/widgets/components/support-dialog'
import { Avatar } from '@/ui/shared/widgets/components/avatar'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { DropdownMenu, DropdownMenuTrigger } from '@/ui/shadcn/dropdown-menu'

import type { UserMenuProps } from './types/user-menu-props'
import { useUserMenu } from './use-user-menu'
import { UserMenuContent } from './user-menu-content'

export type { UserMenuProps } from './types/user-menu-props'

export const UserMenu = (props: UserMenuProps) => {
  const { account, error, isPending } = props
  const {
    isManager,
    isSupportOpen,
    profileLabel,
    triggerRef,
    handleLogout,
    handleSupportOpenChange,
  } = useUserMenu(props)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`${account.name} — ${profileLabel}`}
          className='flex min-h-12 max-w-[calc(100vw-114px)] shrink-0 items-center gap-2.5 rounded-xl border bg-card px-3 py-2 text-left text-sm font-bold focus-visible:outline-2 focus-visible:outline-primary sm:w-[198px] sm:gap-3 sm:px-3.5'
          ref={triggerRef}
        >
          <Avatar name={account.name} className='size-8 bg-success-soft text-success' />
          <span className='min-w-0 flex-1 truncate'>
            <span>{account.name}</span>
            <span aria-hidden='true' className='hidden sm:inline'>
              {' — '}
            </span>
            <span className='hidden sm:inline'>{profileLabel}</span>
          </span>
          <Icon name='chevron-down' className='size-4 shrink-0 text-muted-foreground' />
        </DropdownMenuTrigger>
        <UserMenuContent
          email={account.email}
          hasError={Boolean(error)}
          isManager={isManager}
          isPending={isPending}
          onLogout={handleLogout}
          onOpenSupport={() => handleSupportOpenChange(true)}
        />
      </DropdownMenu>
      {isManager ? (
        <SupportDialog
          account={account}
          finalFocus={triggerRef}
          isOpen={isSupportOpen}
          onOpenChange={handleSupportOpenChange}
        />
      ) : null}
    </>
  )
}
