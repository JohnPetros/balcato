import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { RestResponse } from '@balcato/core/shared/responses/rest-response'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BillingService } from '@/rest/services/billing-service'
import { useEstablishmentSettingsQuery } from '@/ui/identity/hooks/use-establishment-settings-query'
import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { useFiscalEarlyAccessCard } from '../use-fiscal-early-access-card'

vi.mock('@/ui/identity/hooks/use-establishment-settings-query', () => ({
  useEstablishmentSettingsQuery: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-auth-context', () => ({ useAuthContext: vi.fn() }))
vi.mock('@/ui/shared/hooks/use-rest-context', () => ({ useRestContext: vi.fn() }))

const useEstablishmentSettingsQueryMock = vi.mocked(useEstablishmentSettingsQuery)
const useAuthContextMock = vi.mocked(useAuthContext)
const useRestContextMock = vi.mocked(useRestContext)
const restClientGetMock = vi.fn()

const NOT_SENT = new RestResponse({ statusCode: 404, errorMessage: 'Não encontrada.' })
const UNAVAILABLE = new RestResponse({ statusCode: 500, errorMessage: 'Falhou.' })
const SENT = new RestResponse({
  statusCode: 200,
  body: {
    id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    requestedAt: '2026-06-20T17:32:00.000Z',
    requestedByName: 'Carlo Mendes',
  },
})

function mockSettings(isLoading = false) {
  useEstablishmentSettingsQueryMock.mockReturnValue({
    settings: isLoading
      ? undefined
      : { establishment: { timeZone: 'America/Sao_Paulo' } },
    isLoading,
  } as ReturnType<typeof useEstablishmentSettingsQuery>)
}

// The real query hook runs over the real service and mapper with a mocked client.
function renderCardHook() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children)

  return renderHook(() => useFiscalEarlyAccessCard(), { wrapper }).result
}

describe('useFiscalEarlyAccessCard', () => {
  beforeEach(() => {
    useAuthContextMock.mockReturnValue({
      account: { establishmentId: 'shop-1' },
    } as ReturnType<typeof useAuthContext>)
    useRestContextMock.mockReturnValue({
      billingService: BillingService({ get: restClientGetMock } as never),
    } as unknown as ReturnType<typeof useRestContext>)
    mockSettings()
    restClientGetMock.mockResolvedValue(NOT_SENT)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    document.body.replaceChildren()
  })

  it('is loading while the check is pending', () => {
    restClientGetMock.mockReturnValue(new Promise(() => {}))

    const result = renderCardHook()

    expect(result.current.state).toBe('loading')
    expect(restClientGetMock).toHaveBeenCalledWith(
      '/subscriptions/fiscal-early-access-request',
    )
  })

  it('offers the request when the shop has sent none', async () => {
    const result = renderCardHook()

    await waitFor(() => expect(result.current.state).toBe('available'))
    expect(result.current.sentOrigin).toBe('')
    expect(result.current.plannedPrice).toBe('R$ 199,90')
    expect(result.current.facts).toContain('1.000 notas por ciclo')
    expect(useEstablishmentSettingsQueryMock).toHaveBeenLastCalledWith({
      isEnabled: false,
    })
  })

  it('tells who sent the request and when, in the shop time zone', async () => {
    restClientGetMock.mockResolvedValue(SENT)

    const result = renderCardHook()

    await waitFor(() => expect(result.current.state).toBe('sent'))
    expect(result.current.sentOrigin).toBe('Em 20 de junho de 2026 por Carlo')
    expect(result.current.timeZone).toBe('America/Sao_Paulo')
  })

  it('keeps loading until the shop time zone is known', async () => {
    restClientGetMock.mockResolvedValue(SENT)
    mockSettings(true)

    const result = renderCardHook()

    await waitFor(() =>
      expect(useEstablishmentSettingsQueryMock).toHaveBeenLastCalledWith({
        isEnabled: true,
      }),
    )
    expect(result.current.state).toBe('loading')
  })

  it.each([
    ['the server fails', UNAVAILABLE],
    ['the answer is invalid', new RestResponse({ statusCode: 200, body: {} })],
  ])('reports a failed check when %s', async (_case, response) => {
    restClientGetMock.mockResolvedValue(response)

    const result = renderCardHook()

    await waitFor(() => expect(result.current.state).toBe('failed'))
  })

  it('repeats the check on retry and keeps the focus on the card', async () => {
    restClientGetMock.mockResolvedValueOnce(UNAVAILABLE)
    const result = renderCardHook()
    await waitFor(() => expect(result.current.state).toBe('failed'))
    const region = document.createElement('section')
    region.tabIndex = -1
    document.body.append(region)
    result.current.regionRef.current = region
    expect(document.activeElement).toBe(document.body)

    act(() => {
      result.current.handleRetry()
    })

    expect(document.activeElement).toBe(region)
    await waitFor(() => expect(result.current.state).toBe('available'))
    expect(restClientGetMock).toHaveBeenCalledTimes(2)
  })

  it('opens and closes the dialog, returning focus to the button or the card', async () => {
    const result = renderCardHook()
    await waitFor(() => expect(result.current.state).toBe('available'))
    const region = document.createElement('section')
    const button = document.createElement('button')
    result.current.regionRef.current = region

    act(() => {
      result.current.handleOpenDialog()
    })
    expect(result.current.isDialogOpen).toBe(true)
    expect(result.current.resolveFinalFocus()).toBe(region)
    result.current.requestButtonRef.current = button
    expect(result.current.resolveFinalFocus()).toBe(button)

    act(() => {
      result.current.handleCloseDialog()
    })
    expect(result.current.isDialogOpen).toBe(false)
  })
})
