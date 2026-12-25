import {
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '@/ui/shadcn/dropdown-menu'
import { Anchor } from '@/ui/shared/widgets/components/anchor'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type UserMenuContentProps = {
  email: string
  hasError: boolean
  isManager: boolean
  isPending: boolean
  onLogout: () => void
  onOpenSupport: () => void
}

export const UserMenuContent = ({
  email,
  hasError,
  isManager,
  isPending,
  onLogout,
  onOpenSupport,
}: UserMenuContentProps) => (
  <DropdownMenuContent
    align='end'
    className='w-64 rounded-xl p-3 text-popover-foreground shadow-dialog'
  >
    <DropdownMenuGroup>
      <DropdownMenuLabel className='break-words px-0 text-xs text-muted-foreground'>
        {email}
      </DropdownMenuLabel>
    </DropdownMenuGroup>
    <DropdownMenuItem
      className='mt-3 min-h-10 w-full rounded-lg border px-3 text-left text-sm font-bold'
      render={<Anchor route='account' />}
    >
      <Icon name='user-round' className='size-4' />
      Minha conta
    </DropdownMenuItem>
    {isManager ? (
      <DropdownMenuItem
        className='mt-3 min-h-10 w-full rounded-lg border px-3 text-left text-sm font-bold'
        onClick={onOpenSupport}
      >
        <Icon name='life-buoy' className='size-4' />
        Falar com o suporte
      </DropdownMenuItem>
    ) : null}
    {hasError ? (
      <p className='mt-3 text-xs text-destructive' role='alert'>
        Não foi possível sair agora. Tente novamente.
      </p>
    ) : null}
    <DropdownMenuItem
      className='mt-3 min-h-10 w-full rounded-lg border px-3 text-left text-sm font-bold'
      disabled={isPending}
      onClick={onLogout}
    >
      <Icon name='door-open' className='size-4' />
      {isPending ? 'Saindo…' : 'Sair deste dispositivo'}
    </DropdownMenuItem>
  </DropdownMenuContent>
)
