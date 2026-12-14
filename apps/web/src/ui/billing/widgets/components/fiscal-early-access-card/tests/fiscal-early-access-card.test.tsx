import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { FiscalEarlyAccessDialogProps } from '@/ui/billing/widgets/components/fiscal-early-access-dialog'

import { FiscalEarlyAccessCard } from '..'
import { useFiscalEarlyAccessCard } from '../use-fiscal-early-access-card'

vi.mock('../use-fiscal-early-access-card', () => ({
  useFiscalEarlyAccessCard: vi.fn(),
}))
vi.mock('@/ui/billing/widgets/components/fiscal-early-access-dialog', () => ({
  FiscalEarlyAccessDialog: ({ open, timeZone, onClose }: FiscalEarlyAccessDialogProps) =>
    open ? (
      <div aria-label='Solicitar acesso' role='dialog'>
        <p>{timeZone}</p>
        <button onClick={onClose} type='button'>
          Fechar diálogo
        </button>
      </div>
    ) : null,
}))

const useFiscalEarlyAccessCardMock = vi.mocked(useFiscalEarlyAccessCard)
const handleOpenDialogMock = vi.fn()
const handleCloseDialogMock = vi.fn()
const handleRetryMock = vi.fn()

function fakeCard(
  overrides: Partial<ReturnType<typeof useFiscalEarlyAccessCard>> = {},
): ReturnType<typeof useFiscalEarlyAccessCard> {
  return {
    state: 'available',
    facts:
      '1.000 notas por ciclo · R$ 0,10 por nota extra · ainda não disponível para contratação',
    plannedPrice: 'R$ 199,90',
    sentOrigin: '',
    timeZone: 'America/Sao_Paulo',
    isDialogOpen: false,
    regionRef: { current: null },
    requestButtonRef: { current: null },
    handleOpenDialog: handleOpenDialogMock,
    handleCloseDialog: handleCloseDialogMock,
    handleRetry: handleRetryMock,
    resolveFinalFocus: () => null,
    ...overrides,
  }
}

function renderCard(overrides?: Partial<ReturnType<typeof useFiscalEarlyAccessCard>>) {
  useFiscalEarlyAccessCardMock.mockReturnValue(fakeCard(overrides))
  render(<FiscalEarlyAccessCard />)

  return screen.getByRole('region', { name: 'Plano Balcato Fiscal' })
}

describe('FiscalEarlyAccessCard', () => {
  beforeEach(() => {
    useFiscalEarlyAccessCardMock.mockReturnValue(fakeCard())
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows the planned offer with the request action when there is no request', () => {
    const card = renderCard()

    expect(within(card).getByRole('heading', { name: 'Balcato Fiscal' })).toBeDefined()
    expect(within(card).getByText('Em breve')).toBeDefined()
    expect(card.textContent).toContain(
      'Tudo do Balcato Completo, mais a emissão de NFC-e das suas vendas no balcão e por entrega.',
    )
    expect(card.textContent).toContain('1.000 notas por ciclo')
    expect(card.textContent).toContain('Preço previsto')
    expect(card.textContent).toContain('R$ 199,90/mês')
    expect(card.textContent).toContain('É uma solicitação, não uma compra.')
    fireEvent.click(
      within(card).getByRole('button', { name: 'Solicitar acesso antecipado' }),
    )
    expect(handleOpenDialogMock).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('announces quietly that the request is being checked', () => {
    renderCard({ state: 'loading' })

    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Verificando sua solicitação…')
    expect(status.getAttribute('aria-busy')).toBe('true')
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('offers to check again without an alert when the check fails', () => {
    renderCard({ state: 'failed' })

    expect(screen.getByRole('status').textContent).toBe(
      'Não foi possível verificar sua solicitação.',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(handleRetryMock).toHaveBeenCalledOnce()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the sent request with no badge, button or private answers', () => {
    const card = renderCard({
      state: 'sent',
      sentOrigin: 'Em 20 de junho de 2026 por Carlo',
    })

    const status = screen.getByRole('status')
    expect(status.textContent).toContain('Solicitação enviada')
    expect(status.textContent).toContain('Em 20 de junho de 2026 por Carlo')
    expect(status.textContent).toContain('Vamos entrar em contato em breve.')
    expect(within(card).queryByText('Em breve')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(card.textContent).not.toMatch(/\(\d{2}\)|@|WhatsApp/)
  })

  it('opens and closes the dialog with the shop time zone', () => {
    renderCard({ isDialogOpen: true })

    const dialog = screen.getByRole('dialog', { name: 'Solicitar acesso' })
    expect(dialog.textContent).toContain('America/Sao_Paulo')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar diálogo' }))
    expect(handleCloseDialogMock).toHaveBeenCalledOnce()
  })
})
