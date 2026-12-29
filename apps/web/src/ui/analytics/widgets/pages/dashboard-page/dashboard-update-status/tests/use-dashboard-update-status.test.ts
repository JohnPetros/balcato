import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  useDashboardUpdateStatus,
  type UseDashboardUpdateStatusProps,
} from '../use-dashboard-update-status'

function createAnalytics(updatedAt: string): SalesAnalytics {
  return {
    updatedAt: new Date(updatedAt),
    selected: { timeZone: 'America/Sao_Paulo' },
  } as SalesAnalytics
}

function renderUpdateStatus(initialProps: UseDashboardUpdateStatusProps) {
  return renderHook(useDashboardUpdateStatus, { initialProps })
}

describe('useDashboardUpdateStatus', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Asia/Tokyo')
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-13T13:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it('reads the time of the current day in the establishment timezone', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('Asia/Tokyo')

    const { result } = renderUpdateStatus({
      analytics: createAnalytics('2026-09-13T13:00:00Z'),
      isLoading: false,
    })

    expect(result.current).toEqual({
      status: 'updated',
      label: 'Atualizado hoje às 10:00',
    })
  })

  it('shows the date when the local day differs although the UTC day is the same', () => {
    const { result } = renderUpdateStatus({
      analytics: createAnalytics('2026-09-13T01:00:00Z'),
      isLoading: false,
    })

    expect(result.current.label).toBe('Atualizado em 12 de set. às 22:00')
  })

  it('keeps today when the local day is the same although the UTC day differs', () => {
    vi.setSystemTime(new Date('2026-09-14T01:00:00Z'))

    const { result } = renderUpdateStatus({
      analytics: createAnalytics('2026-09-13T23:30:00Z'),
      isLoading: false,
    })

    expect(result.current.label).toBe('Atualizado hoje às 20:30')
  })

  it('shows the date for the same day and month of another year', () => {
    const { result } = renderUpdateStatus({
      analytics: createAnalytics('2025-09-13T13:00:00Z'),
      isLoading: false,
    })

    expect(result.current.label).toBe('Atualizado em 13 de set. às 10:00')
  })

  it('claims no update while loading, after a first failure and during its retry', () => {
    const { result, rerender } = renderUpdateStatus({
      analytics: undefined,
      isLoading: true,
    })
    expect(result.current).toEqual({ status: 'loading', label: undefined })

    rerender({ analytics: undefined, isLoading: false })
    expect(result.current).toEqual({ status: 'never-updated', label: undefined })

    rerender({ analytics: undefined, isLoading: true })
    expect(result.current).toEqual({ status: 'loading', label: undefined })

    rerender({
      analytics: createAnalytics('2026-09-13T13:00:00Z'),
      isLoading: false,
    })
    expect(result.current.label).toBe('Atualizado hoje às 10:00')
  })

  it('claims no update when the first request is paused offline', () => {
    const { result } = renderUpdateStatus({ analytics: undefined, isLoading: false })

    expect(result.current).toEqual({ status: 'never-updated', label: undefined })
  })

  it('keeps the last successful time after a failed refresh', () => {
    const analytics = createAnalytics('2026-09-13T13:00:00Z')
    const { result, rerender } = renderUpdateStatus({ analytics, isLoading: false })

    vi.setSystemTime(new Date('2026-09-13T13:10:00Z'))
    rerender({ analytics, isLoading: false })

    expect(result.current).toEqual({
      status: 'updated',
      label: 'Atualizado hoje às 10:00',
    })
  })
})
