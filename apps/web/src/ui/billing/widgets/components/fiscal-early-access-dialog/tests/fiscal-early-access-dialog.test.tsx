import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FiscalEarlyAccessDialog } from '..'
import { useFiscalEarlyAccessDialog } from '../use-fiscal-early-access-dialog'

vi.mock('../use-fiscal-early-access-dialog', () => ({
  useFiscalEarlyAccessDialog: vi.fn(),
}))

type DialogResult = ReturnType<typeof useFiscalEarlyAccessDialog>

const useFiscalEarlyAccessDialogMock = vi.mocked(useFiscalEarlyAccessDialog)
const nfceChangeMock = vi.fn()
const salesChangeMock = vi.fn()
const whatsappChangeMock = vi.fn()
const commentChangeMock = vi.fn()
const handleCloseMock = vi.fn()
const handleOpenChangeMock = vi.fn()
const handleSubmitMock = vi.fn()

function fakeField(onValueChange: (value: string) => void, value = '') {
  return { ref: vi.fn(), value, errorMessage: undefined, onValueChange }
}

function fakeDialog(overrides: Partial<DialogResult> = {}): DialogResult {
  return {
    view: 'form',
    title: 'Solicitar acesso antecipado ao Balcato Fiscal',
    description: 'Isto é uma solicitação, não uma compra.',
    resultRows: [],
    announcement: '',
    closeButtonRef: { current: null },
    nfceIssuance: fakeField(nfceChangeMock),
    monthlySalesRange: fakeField(salesChangeMock),
    whatsapp: fakeField(whatsappChangeMock),
    comment: fakeField(commentChangeMock),
    isSending: false,
    hasFailed: false,
    submitLabel: 'Enviar solicitação',
    handleClose: handleCloseMock,
    handleOpenChange: handleOpenChangeMock,
    handleSubmit: handleSubmitMock,
    ...overrides,
  } as DialogResult
}

function renderDialog(overrides: Partial<DialogResult> = {}) {
  useFiscalEarlyAccessDialogMock.mockReturnValue(fakeDialog(overrides))
  render(<FiscalEarlyAccessDialog onClose={handleCloseMock} open />)

  return screen.getByRole('dialog')
}

describe('FiscalEarlyAccessDialog', () => {
  beforeEach(() => {
    handleSubmitMock.mockImplementation((event) => event.preventDefault())
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('asks both questions with their options and the optional contact fields', () => {
    const dialog = renderDialog()

    expect(dialog.textContent).toContain('Solicitar acesso antecipado ao Balcato Fiscal')
    const nfce = within(dialog).getByRole('radiogroup', {
      name: 'Sua loja emite NFC-e hoje?',
    })
    expect(
      within(nfce)
        .getAllByRole('radio')
        .map((radio) => radio.textContent),
    ).toEqual([
      'Sim, com outro sistema',
      'Sim, à mão',
      'Ainda não, mas preciso',
      'Não sei',
    ])
    const sales = within(dialog).getByRole('radiogroup', {
      name: 'Quantas vendas a loja faz por mês?',
    })
    expect(
      within(sales)
        .getAllByRole('radio')
        .map((radio) => radio.textContent),
    ).toEqual(['Até 500', '501 a 1.000', '1.001 a 3.000', 'Mais de 3.000'])
    expect(
      within(dialog)
        .getByRole('textbox', { name: /WhatsApp para contato\s*\(opcional\)/ })
        .getAttribute('placeholder'),
    ).toBe('(00) 00000-0000')
    expect(dialog.textContent).toContain(
      'Usamos este número só para falar sobre o Balcato Fiscal.',
    )
    expect(
      within(dialog)
        .getByRole('textbox', { name: /Comentário\s*\(opcional\)/ })
        .getAttribute('placeholder'),
    ).toBe('Conte o que você espera da emissão de notas')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('delegates answers, typing, sending and cancelling', () => {
    const dialog = renderDialog()

    fireEvent.click(within(dialog).getByRole('radio', { name: 'Não sei' }))
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Até 500' }))
    fireEvent.change(within(dialog).getByRole('textbox', { name: /WhatsApp/ }), {
      target: { value: '11987654321' },
    })
    fireEvent.change(within(dialog).getByRole('textbox', { name: /Comentário/ }), {
      target: { value: 'Temos delivery' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enviar solicitação' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    expect(nfceChangeMock).toHaveBeenCalledWith('unsure')
    expect(salesChangeMock).toHaveBeenCalledWith('up-to-500')
    expect(whatsappChangeMock).toHaveBeenCalledWith('11987654321')
    expect(commentChangeMock).toHaveBeenCalledWith('Temos delivery')
    expect(handleSubmitMock).toHaveBeenCalledOnce()
    expect(handleCloseMock).toHaveBeenCalledOnce()
  })

  it('ties each error message to its field', () => {
    const dialog = renderDialog({
      nfceIssuance: {
        ...fakeField(nfceChangeMock),
        errorMessage: 'Escolha uma resposta para enviar.',
      },
      monthlySalesRange: {
        ...fakeField(salesChangeMock),
        errorMessage: 'Escolha uma faixa para enviar.',
      },
      whatsapp: {
        ...fakeField(whatsappChangeMock),
        errorMessage: 'Informe o DDD e o número completo.',
      },
      comment: {
        ...fakeField(commentChangeMock),
        errorMessage: 'Use no máximo 500 caracteres.',
      },
    })

    const fields = [
      [
        within(dialog).getByRole('radiogroup', { name: /NFC-e/ }),
        'Escolha uma resposta para enviar.',
      ],
      [
        within(dialog).getByRole('radiogroup', { name: /vendas/ }),
        'Escolha uma faixa para enviar.',
      ],
      [
        within(dialog).getByRole('textbox', { name: /WhatsApp/ }),
        'Informe o DDD e o número completo.',
      ],
      [
        within(dialog).getByRole('textbox', { name: /Comentário/ }),
        'Use no máximo 500 caracteres.',
      ],
    ] as const
    for (const [field, message] of fields) {
      expect(field.getAttribute('aria-invalid')).toBe('true')
      const [errorId] = field.getAttribute('aria-describedby')?.split(' ') ?? []
      expect(document.getElementById(errorId)?.textContent).toBe(message)
    }
    expect(screen.getAllByRole('alert')).toHaveLength(4)
  })

  it('disables every control while sending', () => {
    const dialog = renderDialog({ isSending: true, submitLabel: 'Enviando…' })

    for (const radio of within(dialog).getAllByRole('radio')) {
      expect(radio.getAttribute('aria-disabled')).toBe('true')
    }
    for (const field of within(dialog).getAllByRole('textbox')) {
      expect(field).toHaveProperty('disabled', true)
    }
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toHaveProperty(
      'disabled',
      true,
    )
    expect(
      within(dialog)
        .getByRole('button', { name: 'Enviando…' })
        .getAttribute('aria-disabled'),
    ).toBe('true')
  })

  it('keeps the answers beside the failure alert and offers to try again', () => {
    const dialog = renderDialog({
      hasFailed: true,
      submitLabel: 'Tentar de novo',
      nfceIssuance: fakeField(nfceChangeMock, 'manual'),
      whatsapp: fakeField(whatsappChangeMock, '(11) 98765-4321'),
    })

    expect(screen.getByRole('alert').textContent).toBe(
      'Não foi possível enviar agora. Suas respostas foram mantidas. Tente de novo em instantes.',
    )
    expect(
      within(dialog)
        .getByRole('radio', { name: 'Sim, à mão' })
        .getAttribute('aria-checked'),
    ).toBe('true')
    expect(within(dialog).getByRole('textbox', { name: /WhatsApp/ })).toHaveProperty(
      'value',
      '(11) 98765-4321',
    )
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tentar de novo' }))
    expect(handleSubmitMock).toHaveBeenCalledOnce()
  })

  it('scrolls to the failure once, not again while the Manager types', () => {
    const scrollIntoViewMock = vi.fn()
    Element.prototype.scrollIntoView = scrollIntoViewMock
    const failed = { hasFailed: true, submitLabel: 'Tentar de novo' as const }
    useFiscalEarlyAccessDialogMock.mockReturnValue(fakeDialog(failed))
    const { rerender } = render(
      <FiscalEarlyAccessDialog onClose={handleCloseMock} open />,
    )

    useFiscalEarlyAccessDialogMock.mockReturnValue(
      fakeDialog({ ...failed, comment: fakeField(commentChangeMock, 'Delivery') }),
    )
    rerender(<FiscalEarlyAccessDialog onClose={handleCloseMock} open />)

    expect(screen.getByRole('textbox', { name: /Comentário/ })).toHaveProperty(
      'value',
      'Delivery',
    )
    expect(scrollIntoViewMock).toHaveBeenCalledOnce()
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })

  it('announces the sent result with its rows', () => {
    const dialog = renderDialog({
      view: 'sent',
      title: 'Solicitação enviada',
      description:
        'Vamos entrar em contato em breve. Nada muda na sua assinatura até lá.',
      announcement: 'Solicitação enviada. Vamos entrar em contato em breve.',
      resultRows: [
        { label: 'Enviada em', value: '20 de junho de 2026, por Carlo' },
        { label: 'WhatsApp', value: '(11) 98765-4321' },
      ],
    })

    expect(screen.getByRole('status').textContent).toBe(
      'Solicitação enviada. Vamos entrar em contato em breve.',
    )
    expect(dialog.textContent).toContain('Enviada em20 de junho de 2026, por Carlo')
    expect(dialog.textContent).toContain('WhatsApp(11) 98765-4321')
    expect(within(dialog).queryByRole('radiogroup')).toBeNull()
    const [, footerClose] = within(dialog).getAllByRole('button', { name: 'Fechar' })
    fireEvent.click(footerClose)
    expect(handleCloseMock).toHaveBeenCalledOnce()
  })

  it('tells that the shop had already sent a request', () => {
    const dialog = renderDialog({
      view: 'already-sent',
      title: 'Sua loja já enviou uma solicitação',
      description:
        'Enviada em 20 de junho de 2026 por Ana. Não é preciso enviar de novo: vamos entrar em contato em breve.',
    })

    expect(
      screen.getByRole('dialog', { name: 'Sua loja já enviou uma solicitação' }),
    ).toBe(dialog)
    expect(dialog.textContent).toContain('Enviada em 20 de junho de 2026 por Ana.')
    expect(dialog.querySelector('dl')).toBeNull()
    expect(within(dialog).getAllByRole('button', { name: 'Fechar' })).toHaveLength(2)
  })

  it('renders nothing while closed', () => {
    useFiscalEarlyAccessDialogMock.mockReturnValue(fakeDialog())

    render(<FiscalEarlyAccessDialog onClose={handleCloseMock} open={false} />)

    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
