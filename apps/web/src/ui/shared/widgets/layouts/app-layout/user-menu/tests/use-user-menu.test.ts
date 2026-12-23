import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { UserMenuProps } from '../types/user-menu-props'
import { useUserMenu } from '../use-user-menu'

function createProps(profile: 'manager' | 'operator'): UserMenuProps {
  return {
    account: {
      id: 'account-id',
      establishmentId: 'establishment-id',
      establishmentName: 'Balcato',
      name: 'Example User',
      email: 'example@balcato.test',
      profile,
    },
    error: null,
    isPending: false,
    onLogout: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  }
}

describe('useUserMenu', () => {
  it('maps each profile to its visible label', () => {
    const manager = renderHook(() => useUserMenu(createProps('manager')))
    const operator = renderHook(() => useUserMenu(createProps('operator')))

    expect(manager.result.current.profileLabel).toBe('Gerente')
    expect(operator.result.current.profileLabel).toBe('Operador')
    expect(manager.result.current.isManager).toBe(true)
    expect(operator.result.current.isManager).toBe(false)
  })

  it('delegates logout through its public handler', () => {
    const props = createProps('operator')
    const { result } = renderHook(() => useUserMenu(props))

    act(() => result.current.handleLogout())

    expect(props.onLogout).toHaveBeenCalledOnce()
  })

  it('opens and closes the support dialog', () => {
    const { result } = renderHook(() => useUserMenu(createProps('manager')))

    expect(result.current.isSupportOpen).toBe(false)
    act(() => result.current.handleSupportOpenChange(true))
    expect(result.current.isSupportOpen).toBe(true)
    act(() => result.current.handleSupportOpenChange(false))
    expect(result.current.isSupportOpen).toBe(false)
  })
})
