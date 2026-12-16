import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SUPPORT_CONTACT } from '@/constants/support-contact'

import { useSupportDialog } from '../use-support-dialog'

vi.mock('@/constants/support-contact', () => ({
  SUPPORT_CONTACT: { email: 'support@example.com', whatsappNumber: '5511900000000' },
}))

const writeTextMock = vi.fn()
const onOpenChangeMock = vi.fn()

function renderSupportDialogHook() {
  return renderHook(() =>
    useSupportDialog({
      account: { name: 'Ana & João', email: 'ana+loja@example.com' },
      onOpenChange: onOpenChangeMock,
    }),
  )
}

describe('useSupportDialog', () => {
  beforeEach(() => {
    SUPPORT_CONTACT.whatsappNumber = '5511900000000'
    onOpenChangeMock.mockReset()
    writeTextMock.mockReset().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText: writeTextMock } })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('identifies the manager in the prefilled WhatsApp message', () => {
    const { result } = renderSupportDialogHook()
    const url = new URL(result.current.whatsappUrl ?? '')

    expect(url.origin + url.pathname).toBe('https://wa.me/5511900000000')
    expect(url.searchParams.get('text')).toBe(
      'Olá! Preciso de ajuda com o Balcato.\n\nNome: Ana & João\nE-mail: ana+loja@example.com',
    )
  })

  it('offers no WhatsApp link while the number is not configured', () => {
    SUPPORT_CONTACT.whatsappNumber = null

    expect(renderSupportDialogHook().result.current.whatsappUrl).toBeNull()
  })

  it('copies the support address and resets the confirmation on close', async () => {
    const { result } = renderSupportDialogHook()

    await act(() => result.current.handleCopyEmail())

    expect(result.current.email).toBe('support@example.com')
    expect(writeTextMock).toHaveBeenCalledWith('support@example.com')
    expect(result.current.copyStatus).toBe('copied')

    act(() => result.current.handleOpenChange(false))

    expect(result.current.copyStatus).toBe('idle')
    expect(onOpenChangeMock).toHaveBeenCalledWith(false)
  })

  it('reports a copy failure', async () => {
    writeTextMock.mockRejectedValue(new Error('denied'))
    const { result } = renderSupportDialogHook()

    await act(() => result.current.handleCopyEmail())

    expect(result.current.copyStatus).toBe('failed')
  })
})
