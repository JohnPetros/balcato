import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Avatar } from '../index'
import { getAvatarColor, getAvatarInitials } from '../avatar-color'

describe('Avatar', () => {
  it('renders initials and derives a stable color from the name', () => {
    const { rerender } = render(<Avatar name='Balcato Manager' />)
    const avatar = screen.getByText('BM')
    const initialClassName = avatar.className

    rerender(<Avatar name='  balcato manager  ' />)

    expect(screen.getByText('BM').className).toBe(initialClassName)
    expect(getAvatarColor('Balcato Manager')).toEqual(
      getAvatarColor('  balcato manager  '),
    )
    expect(getAvatarColor('Balcato Manager')).not.toEqual(
      getAvatarColor('Balcato Cashier'),
    )
  })

  it('falls back to a placeholder for an empty name', () => {
    expect(getAvatarInitials('')).toBe('?')
  })
})
