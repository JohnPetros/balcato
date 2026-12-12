import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useFiscalRequestForm } from '../use-fiscal-request-form'

describe('useFiscalRequestForm', () => {
  it('scrolls the failure into view with a callback that stays stable', () => {
    const scrollIntoView = vi.fn()
    const element = Object.assign(document.createElement('div'), { scrollIntoView })
    const { result, rerender } = renderHook(() => useFiscalRequestForm())
    const { revealFailure } = result.current

    rerender()
    result.current.revealFailure(element)
    result.current.revealFailure(null)

    expect(result.current.revealFailure).toBe(revealFailure)
    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' })
  })
})
