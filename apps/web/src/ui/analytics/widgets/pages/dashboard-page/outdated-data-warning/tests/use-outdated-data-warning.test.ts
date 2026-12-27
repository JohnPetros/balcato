import { cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useEstablishmentSettingsQuery } from '@/ui/identity/hooks/use-establishment-settings-query'

import {
  useOutdatedDataWarning,
  type UseOutdatedDataWarningProps,
} from '../use-outdated-data-warning'

vi.mock('@/ui/identity/hooks/use-establishment-settings-query', () => ({
  useEstablishmentSettingsQuery: vi.fn(),
}))

const useEstablishmentSettingsQueryMock = vi.mocked(useEstablishmentSettingsQuery)

function mockSettings(timeZone: string | undefined) {
  useEstablishmentSettingsQueryMock.mockReturnValue({
    settings: timeZone ? { establishment: { timeZone } } : undefined,
  } as unknown as ReturnType<typeof useEstablishmentSettingsQuery>)
}

function renderWarning(initialProps: UseOutdatedDataWarningProps) {
  return renderHook(useOutdatedDataWarning, { initialProps })
}

describe('useOutdatedDataWarning', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Asia/Tokyo')
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-13T13:00:00Z'))
    useEstablishmentSettingsQueryMock.mockReset()
    mockSettings(undefined)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('reads the last update in the given timezone without loading settings', () => {
    const { result } = renderWarning({
      updatedAt: new Date('2026-09-13T13:00:00Z'),
      timeZone: 'America/Sao_Paulo',
    })

    expect(result.current.lastUpdate).toBe('hoje às 10:00')
    expect(useEstablishmentSettingsQueryMock).toHaveBeenCalledWith({ isEnabled: false })
  })

  it('shows the date of an update from an earlier local day', () => {
    const { result } = renderWarning({
      updatedAt: new Date('2026-09-13T01:00:00Z'),
      timeZone: 'America/Sao_Paulo',
    })

    expect(result.current.lastUpdate).toBe('em 12 de set. às 22:00')
  })

  it('takes the timezone from the establishment settings when none is given', () => {
    mockSettings('America/Manaus')

    const { result } = renderWarning({
      updatedAt: new Date('2026-09-13T13:00:00Z'),
      timeZone: undefined,
    })

    expect(result.current.lastUpdate).toBe('hoje às 09:00')
    expect(useEstablishmentSettingsQueryMock).toHaveBeenCalledWith({ isEnabled: true })
  })

  it('claims no time while no establishment timezone is known', () => {
    const { result } = renderWarning({
      updatedAt: new Date('2026-09-13T13:00:00Z'),
      timeZone: undefined,
    })

    expect(result.current.lastUpdate).toBeUndefined()
  })
})
