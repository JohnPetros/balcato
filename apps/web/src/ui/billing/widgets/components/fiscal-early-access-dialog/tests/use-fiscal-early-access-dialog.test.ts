import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, renderHook } from '@testing-library/react'
import { ServiceUnavailableError } from '@balcato/core/shared/domain/errors'
import { RestResponse } from '@balcato/core/shared/responses/rest-response'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BillingService } from '@/rest/services/billing-service'
import { fiscalEarlyAccessRequestQueryKey } from '@/ui/billing/hooks/use-fiscal-early-access-request-query'
import { useRequestFiscalEarlyAccessAction } from '@/ui/billing/hooks/use-request-fiscal-early-access-action'
import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import {
  type UseFiscalEarlyAccessDialogParams,
  useFiscalEarlyAccessDialog,
} from '../use-fiscal-early-access-dialog'

vi.mock('@/ui/billing/hooks/use-request-fiscal-early-access-action', () => ({
  useRequestFiscalEarlyAccessAction: vi.fn(),
}))

vi.mock('@/ui/shared/hooks/use-auth-context', () => ({ useAuthContext: vi.fn() }))
vi.mock('@/ui/shared/hooks/use-rest-context', () => ({ useRestContext: vi.fn() }))

const useAuthContextMock = vi.mocked(useAuthContext)
const useRestContextMock = vi.mocked(useRestContext)
const restClientPostMock = vi.fn()
const useRequestFiscalEarlyAccessActionMock = vi.mocked(useRequestFiscalEarlyAccessAction)
const requestFiscalEarlyAccessMock = vi.fn()
const resetRequestMock = vi.fn()
const handleCloseMock = vi.fn()

const SENT_REQUEST = {
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  // 14:32 in São Paulo.
  requestedAt: new Date('2026-06-20T17:32:00.000Z'),
  requestedByName: 'Carlo Mendes',
}

function mockAction(
  overrides: Partial<ReturnType<typeof useRequestFiscalEarlyAccessAction>> = {},
) {
  useRequestFiscalEarlyAccessActionMock.mockReturnValue({
    requestFiscalEarlyAccess: requestFiscalEarlyAccessMock,
    requestFiscalEarlyAccessError: null,
    isRequestingFiscalEarlyAccess: false,
    resetRequestFiscalEarlyAccess: resetRequestMock,
    ...overrides,
  })
}

function renderDialogHook() {
  return renderHook(
    (props: UseFiscalEarlyAccessDialogParams) => useFiscalEarlyAccessDialog(props),
    {
      initialProps: {
        open: true,
        timeZone: 'America/Sao_Paulo',
        onClose: handleCloseMock,
      },
    },
  )
}

type DialogHook = ReturnType<typeof renderDialogHook>['result']

async function submit(result: DialogHook) {
  await act(async () => {
    await result.current.handleSubmit()
  })
}

function answer(result: DialogHook, whatsapp = '11987654321', comment = '  Delivery  ') {
  act(() => {
    result.current.nfceIssuance.onValueChange('other-system')
    result.current.monthlySalesRange.onValueChange('501-to-1000')
    result.current.whatsapp.onValueChange(whatsapp)
    result.current.comment.onValueChange(comment)
  })
}

function attachFocusSpies(result: DialogHook) {
  const spies = {
    nfceIssuance: vi.fn(),
    monthlySalesRange: vi.fn(),
    whatsapp: vi.fn(),
    comment: vi.fn(),
  }
  act(() => {
    result.current.nfceIssuance.ref({ focus: spies.nfceIssuance } as never)
    result.current.monthlySalesRange.ref({ focus: spies.monthlySalesRange } as never)
    result.current.whatsapp.ref({ focus: spies.whatsapp } as never)
    result.current.comment.ref({ focus: spies.comment } as never)
  })

  return spies
}

describe('useFiscalEarlyAccessDialog', () => {
  beforeEach(() => {
    mockAction()
    requestFiscalEarlyAccessMock.mockResolvedValue({
      request: SENT_REQUEST,
      created: true,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('asks for both answers and focuses the first question', async () => {
    const { result } = renderDialogHook()
    const focusSpies = attachFocusSpies(result)

    await submit(result)

    expect(result.current.nfceIssuance.errorMessage).toBe(
      'Escolha uma resposta para enviar.',
    )
    expect(result.current.monthlySalesRange.errorMessage).toBe(
      'Escolha uma faixa para enviar.',
    )
    // react-hook-form focuses on the next tick.
    await vi.waitFor(() => expect(focusSpies.nfceIssuance).toHaveBeenCalledOnce())
    expect(focusSpies.monthlySalesRange).not.toHaveBeenCalled()
    expect(requestFiscalEarlyAccessMock).not.toHaveBeenCalled()
  })

  it('rejects an invalid phone and a long comment without sending', async () => {
    const { result } = renderDialogHook()
    const focusSpies = attachFocusSpies(result)
    answer(result, '1012345678', 'a'.repeat(501))

    await submit(result)

    expect(result.current.whatsapp.value).toBe('(10) 1234-5678')
    expect(result.current.whatsapp.errorMessage).toBe(
      'Informe o DDD e o número completo.',
    )
    expect(result.current.comment.errorMessage).toBe('Use no máximo 500 caracteres.')
    // react-hook-form focuses on the next tick.
    await vi.waitFor(() => expect(focusSpies.whatsapp).toHaveBeenCalledOnce())
    expect(focusSpies.comment).not.toHaveBeenCalled()
    expect(requestFiscalEarlyAccessMock).not.toHaveBeenCalled()
  })

  it('sends the normalized answers and shows them in the sent result', async () => {
    const { result } = renderDialogHook()
    answer(result)

    await submit(result)

    expect(requestFiscalEarlyAccessMock).toHaveBeenCalledWith({
      nfceIssuance: 'other-system',
      monthlySalesRange: '501-to-1000',
      whatsapp: '11987654321',
      comment: 'Delivery',
    })
    expect(result.current.view).toBe('sent')
    expect(result.current.title).toBe('Solicitação enviada')
    expect(result.current.resultRows).toEqual([
      { label: 'Enviada em', value: '20 de junho de 2026, por Carlo' },
      { label: 'Emite NFC-e hoje', value: 'Sim, com outro sistema' },
      { label: 'Vendas por mês', value: '501 a 1.000' },
      { label: 'WhatsApp', value: '(11) 98765-4321' },
    ])
    expect(result.current.announcement).toContain('Solicitação enviada.')
  })

  it('leaves out the WhatsApp row and the optional values when not given', async () => {
    const { result } = renderDialogHook()
    answer(result, '', '')

    await submit(result)

    expect(requestFiscalEarlyAccessMock).toHaveBeenCalledWith({
      nfceIssuance: 'other-system',
      monthlySalesRange: '501-to-1000',
      whatsapp: undefined,
      comment: undefined,
    })
    expect(result.current.resultRows.map((row) => row.label)).not.toContain('WhatsApp')
  })

  it('names the earlier sender when the shop had already sent', async () => {
    requestFiscalEarlyAccessMock.mockResolvedValue({
      request: { ...SENT_REQUEST, requestedByName: 'Ana Souza' },
      created: false,
    })
    const { result } = renderDialogHook()
    answer(result)

    await submit(result)

    expect(result.current.view).toBe('already-sent')
    expect(result.current.title).toBe('Sua loja já enviou uma solicitação')
    expect(result.current.description).toBe(
      'Enviada em 20 de junho de 2026 por Ana. Não é preciso enviar de novo: vamos entrar em contato em breve.',
    )
  })

  it('keeps the answers after a failure and sends the same body again', async () => {
    requestFiscalEarlyAccessMock.mockRejectedValueOnce(new ServiceUnavailableError())
    const { result, rerender } = renderDialogHook()
    answer(result)

    await submit(result)
    mockAction({ requestFiscalEarlyAccessError: new ServiceUnavailableError() })
    rerender({
      open: true,
      timeZone: 'America/Sao_Paulo',
      onClose: handleCloseMock,
    })

    expect(result.current.view).toBe('form')
    expect(result.current.hasFailed).toBe(true)
    expect(result.current.submitLabel).toBe('Tentar de novo')
    expect(result.current.whatsapp.value).toBe('(11) 98765-4321')

    await submit(result)

    expect(requestFiscalEarlyAccessMock).toHaveBeenCalledTimes(2)
    expect(requestFiscalEarlyAccessMock.mock.calls[1]).toEqual(
      requestFiscalEarlyAccessMock.mock.calls[0],
    )
    expect(result.current.view).toBe('sent')
  })

  it('starts one send only and refuses to close while it runs', async () => {
    requestFiscalEarlyAccessMock.mockReturnValue(new Promise(() => {}))
    const { result, rerender } = renderDialogHook()
    answer(result)

    await act(async () => {
      void result.current.handleSubmit()
      void result.current.handleSubmit()
    })
    mockAction({ isRequestingFiscalEarlyAccess: true })
    rerender({
      open: true,
      timeZone: 'America/Sao_Paulo',
      onClose: handleCloseMock,
    })
    act(() => {
      result.current.handleClose()
      result.current.handleOpenChange(false)
    })

    expect(requestFiscalEarlyAccessMock).toHaveBeenCalledOnce()
    expect(result.current.isSending).toBe(true)
    expect(result.current.submitLabel).toBe('Enviando…')
    expect(handleCloseMock).not.toHaveBeenCalled()
  })

  it('closes on request and opens empty again', async () => {
    const { result, rerender } = renderDialogHook()
    answer(result)
    await submit(result)

    act(() => {
      result.current.handleOpenChange(false)
    })
    rerender({
      open: false,
      timeZone: 'America/Sao_Paulo',
      onClose: handleCloseMock,
    })
    rerender({
      open: true,
      timeZone: 'America/Sao_Paulo',
      onClose: handleCloseMock,
    })

    expect(handleCloseMock).toHaveBeenCalledOnce()
    expect(resetRequestMock).toHaveBeenCalled()
    expect(result.current.view).toBe('form')
    expect(result.current.nfceIssuance.value).toBe('')
    expect(result.current.monthlySalesRange.value).toBe('')
    expect(result.current.whatsapp.value).toBe('')
    expect(result.current.comment.value).toBe('')
    expect(result.current.announcement).toBe('')
  })

  // The send goes through the real action, service and mapper over a mocked client.
  describe('with the real send action', () => {
    const SENT_BODY = {
      id: SENT_REQUEST.id,
      requestedAt: '2026-06-20T17:32:00.000Z',
      requestedByName: 'Carlo Mendes',
    }
    const queryKey = fiscalEarlyAccessRequestQueryKey('shop-1')

    async function renderWithRealAction() {
      const actual = await vi.importActual<
        typeof import('@/ui/billing/hooks/use-request-fiscal-early-access-action')
      >('@/ui/billing/hooks/use-request-fiscal-early-access-action')
      useRequestFiscalEarlyAccessActionMock.mockImplementation(
        actual.useRequestFiscalEarlyAccessAction,
      )
      useAuthContextMock.mockReturnValue({
        account: { establishmentId: 'shop-1' },
      } as ReturnType<typeof useAuthContext>)
      useRestContextMock.mockReturnValue({
        billingService: BillingService({ post: restClientPostMock } as never),
      } as unknown as ReturnType<typeof useRestContext>)
      const queryClient = new QueryClient()
      const wrapper = ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client: queryClient }, children)
      const { result } = renderHook(
        () =>
          useFiscalEarlyAccessDialog({
            open: true,
            timeZone: 'America/Sao_Paulo',
            onClose: handleCloseMock,
          }),
        { wrapper },
      )

      return { result, queryClient }
    }

    it.each([
      [201, 'sent'],
      [200, 'already-sent'],
    ])('stores the request answered with %i as %s', async (statusCode, view) => {
      restClientPostMock.mockResolvedValue(
        new RestResponse({ body: SENT_BODY, statusCode }),
      )
      const { result, queryClient } = await renderWithRealAction()
      answer(result)

      await submit(result)

      await vi.waitFor(() => expect(result.current.view).toBe(view))
      expect(restClientPostMock).toHaveBeenCalledWith(
        '/subscriptions/fiscal-early-access-request',
        {
          nfceIssuance: 'other-system',
          monthlySalesRange: '501-to-1000',
          whatsapp: '11987654321',
          comment: 'Delivery',
        },
      )
      expect(queryClient.getQueryData(queryKey)).toEqual(SENT_REQUEST)
    })

    it('keeps the form and stores nothing when the server is unavailable', async () => {
      restClientPostMock.mockResolvedValue(
        new RestResponse({ statusCode: 503, errorMessage: 'Indisponível.' }),
      )
      const { result, queryClient } = await renderWithRealAction()
      answer(result)

      await submit(result)

      await vi.waitFor(() => expect(result.current.hasFailed).toBe(true))
      expect(result.current.view).toBe('form')
      expect(queryClient.getQueryData(queryKey)).toBeUndefined()
    })
  })
})
