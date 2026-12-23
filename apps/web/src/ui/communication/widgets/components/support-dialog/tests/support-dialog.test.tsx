import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SupportDialog } from '..'
import { useSupportDialog } from '../use-support-dialog'

vi.mock('../use-support-dialog', () => ({ useSupportDialog: vi.fn() }))

const useSupportDialogMock = vi.mocked(useSupportDialog)
const handleCopyEmailMock = vi.fn()
const handleOpenChangeMock = vi.fn()

function mockDialog(overrides: Partial<ReturnType<typeof useSupportDialog>> = {}) {
  useSupportDialogMock.mockReturnValue({
    copyStatus: 'idle',
    email: 'support@example.com',
    whatsappUrl: 'https://wa.me/5511900000000?text=Ola',
    handleCopyEmail: handleCopyEmailMock,
    handleOpenChange: handleOpenChangeMock,
    ...overrides,
  })
}

function renderDialog() {
  render(
    <SupportDialog
      account={{ name: 'Manager Example', email: 'manager@example.com' }}
      isOpen
      onOpenChange={vi.fn()}
    />,
  )
}

describe('SupportDialog', () => {
  beforeEach(() => {
    handleCopyEmailMock.mockReset()
    handleOpenChangeMock.mockReset()
    mockDialog()
  })

  afterEach(cleanup)

  it('offers WhatsApp and email', () => {
    renderDialog()

    const whatsappLink = screen.getByRole('link', { name: 'Abrir WhatsApp' })
    expect(whatsappLink.getAttribute('href')).toBe('https://wa.me/5511900000000?text=Ola')
    expect(whatsappLink.getAttribute('target')).toBe('_blank')
    expect(whatsappLink.hasAttribute('data-sentry-block')).toBe(true)
    expect(screen.getByText('support@example.com')).toBeDefined()
    expect(
      screen.getByRole('link', { name: 'Escrever e-mail' }).getAttribute('href'),
    ).toBe('mailto:support@example.com')
  })

  it('keeps email available when WhatsApp is not configured', () => {
    mockDialog({ whatsappUrl: null })
    renderDialog()

    expect(screen.queryByRole('link', { name: 'Abrir WhatsApp' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Copiar endereço' })).toBeDefined()
  })

  it('delegates copying and closing', () => {
    renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Copiar endereço' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))

    expect(handleCopyEmailMock).toHaveBeenCalledOnce()
    expect(handleOpenChangeMock.mock.calls[0]?.[0]).toBe(false)
  })

  it('confirms the copied address', () => {
    mockDialog({ copyStatus: 'copied' })
    renderDialog()

    expect(screen.getByRole('button', { name: 'Endereço copiado' })).toBeDefined()
    expect(screen.getByRole('status').textContent).toBe('Endereço copiado')
  })

  it('explains a copy failure', () => {
    mockDialog({ copyStatus: 'failed' })
    renderDialog()

    expect(screen.getByRole('alert').textContent).toBe(
      'Não foi possível copiar. Selecione o endereço acima.',
    )
  })
})
