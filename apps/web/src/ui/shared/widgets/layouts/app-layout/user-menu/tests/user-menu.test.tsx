import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'
import { ROUTES } from '@/constants/routes'

import { UserMenu } from '..'
import { useUserMenu } from '../use-user-menu'

vi.mock('../use-user-menu', () => ({
  useUserMenu: vi.fn(),
}))

vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, route, ...props }: AnchorProps) => (
    <a href={ROUTES[route]} {...props}>
      {children}
    </a>
  ),
}))

const useUserMenuMock = vi.mocked(useUserMenu)
const handleLogoutMock = vi.fn()
const handleSupportOpenChangeMock = vi.fn()

function mockUserMenu(overrides: Partial<ReturnType<typeof useUserMenu>> = {}) {
  useUserMenuMock.mockReturnValue({
    isManager: false,
    isSupportOpen: false,
    profileLabel: 'Operador',
    triggerRef: { current: null },
    handleLogout: handleLogoutMock,
    handleSupportOpenChange: handleSupportOpenChangeMock,
    ...overrides,
  })
}

function renderManagerMenu() {
  render(
    <UserMenu
      account={{
        id: 'account-id',
        establishmentId: 'establishment-id',
        establishmentName: 'Balcato',
        name: 'Manager Example',
        email: 'manager@example.com',
        profile: 'manager',
      }}
      error={null}
      isPending={false}
      onLogout={vi.fn<() => Promise<void>>().mockResolvedValue(undefined)}
    />,
  )
}

describe('UserMenu', () => {
  afterEach(cleanup)

  beforeEach(() => {
    handleLogoutMock.mockReset()
    handleSupportOpenChangeMock.mockReset()
    mockUserMenu()
  })

  it('shows the safe account fields and delegates current-device logout', () => {
    render(
      <UserMenu
        account={{
          id: 'account-id',
          establishmentId: 'establishment-id',
          establishmentName: 'Balcato',
          name: 'Operator Example',
          email: 'operator@example.com',
          profile: 'operator',
        }}
        error={null}
        isPending={false}
        onLogout={vi.fn<() => Promise<void>>().mockResolvedValue(undefined)}
      />,
    )

    fireEvent.click(screen.getByText('Operator Example'))

    expect(screen.getByText('Operador')).toBeDefined()
    expect(screen.getByText('operator@example.com')).toBeDefined()
    expect(
      screen.getByRole('menuitem', { name: 'Minha conta' }).getAttribute('href'),
    ).toBe(ROUTES.account)
    expect(screen.queryByRole('menuitem', { name: 'Falar com o suporte' })).toBeNull()

    fireEvent.click(screen.getByRole('menuitem', { name: 'Sair deste dispositivo' }))

    expect(handleLogoutMock).toHaveBeenCalledOnce()
  })

  it('disables logout while the current-device request is pending', () => {
    render(
      <UserMenu
        account={{
          id: 'account-id',
          establishmentId: 'establishment-id',
          establishmentName: 'Balcato',
          name: 'Manager Example',
          email: 'manager@example.com',
          profile: 'manager',
        }}
        error={null}
        isPending
        onLogout={vi.fn<() => Promise<void>>().mockResolvedValue(undefined)}
      />,
    )

    fireEvent.click(screen.getByText('Manager Example'))

    expect(
      screen.getByRole('menuitem', { name: 'Saindo…' }).getAttribute('aria-disabled'),
    ).toBe('true')
  })

  it('lets a manager open support', () => {
    mockUserMenu({ isManager: true, profileLabel: 'Gerente' })
    renderManagerMenu()

    fireEvent.click(screen.getByText('Manager Example'))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Falar com o suporte' }))

    expect(handleSupportOpenChangeMock).toHaveBeenCalledWith(true)
  })

  it('shows the support dialog to a manager while it is open', () => {
    mockUserMenu({ isManager: true, isSupportOpen: true, profileLabel: 'Gerente' })
    renderManagerMenu()

    expect(screen.getByRole('dialog', { name: 'Falar com o suporte' })).toBeDefined()
  })
})
