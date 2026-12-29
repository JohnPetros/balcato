import { act, cleanup, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createElement, type ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useSalesAnalyticsQuery } from '@/ui/analytics/hooks/use-sales-analytics-query'
import { useStockAttentionQuery } from '@/ui/analytics/hooks/use-stock-attention-query'
import { useAnalyticsContext } from '@/ui/shared/hooks/use-analytics-context'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'
import { RestResponse } from '@balcato/core/shared/responses/rest-response'

import { useDashboardPage } from '../use-dashboard-page'

vi.mock('@/ui/analytics/hooks/use-sales-analytics-query', () => ({
  useSalesAnalyticsQuery: vi.fn(),
}))
vi.mock('@/ui/analytics/hooks/use-stock-attention-query', () => ({
  useStockAttentionQuery: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-analytics-context', () => ({
  useAnalyticsContext: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-rest-context', () => ({
  useRestContext: vi.fn(),
}))

const { useSalesAnalyticsQuery: useActualSalesAnalyticsQuery } = await vi.importActual<
  typeof import('@/ui/analytics/hooks/use-sales-analytics-query')
>('@/ui/analytics/hooks/use-sales-analytics-query')
const { useStockAttentionQuery: useActualStockAttentionQuery } = await vi.importActual<
  typeof import('@/ui/analytics/hooks/use-stock-attention-query')
>('@/ui/analytics/hooks/use-stock-attention-query')

const useSalesAnalyticsQueryMock = vi.mocked(useSalesAnalyticsQuery)
const useStockAttentionQueryMock = vi.mocked(useStockAttentionQuery)
const useAnalyticsContextMock = vi.mocked(useAnalyticsContext)
const useRestContextMock = vi.mocked(useRestContext)

type SalesQuery = ReturnType<typeof useSalesAnalyticsQuery>
type StockQuery = ReturnType<typeof useStockAttentionQuery>

const recordDashboardObservationMock = vi.fn()
const salesRefetchMock = vi.fn()
const stockRefetchMock = vi.fn()

const IDLE_QUERY = {
  data: undefined,
  error: null,
  isLoading: false,
  isRefreshing: false,
  isStale: false,
  lastResponseAt: 0,
}

const FAILURE = new Error('Falha com Café secreto')

function salesData(uncoveredNetSalesCents = 0, affectedProducts: unknown[] = []) {
  return {
    margin: { uncoveredNetSalesCents, affectedProducts, coveragePercentage: 0 },
  } as unknown as SalesQuery['data']
}

let salesQuery: SalesQuery
let stockQuery: StockQuery

function setSales(overrides: Partial<SalesQuery> = {}) {
  salesQuery = { ...IDLE_QUERY, refetch: salesRefetchMock, ...overrides }
}

function setStock(overrides: Partial<StockQuery> = {}) {
  stockQuery = { ...IDLE_QUERY, refetch: stockRefetchMock, ...overrides }
}

function recorded(event: string) {
  return recordDashboardObservationMock.mock.calls
    .map(([observation]) => observation)
    .filter((observation) => observation.event === event)
}

describe('useDashboardPage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(1000)
    setSales()
    setStock()
    salesRefetchMock.mockResolvedValue(undefined)
    stockRefetchMock.mockResolvedValue(undefined)
    useSalesAnalyticsQueryMock.mockImplementation(() => salesQuery)
    useStockAttentionQueryMock.mockImplementation(() => stockQuery)
    useAnalyticsContextMock.mockReturnValue({
      recordDashboardObservation: recordDashboardObservationMock,
    } as unknown as ReturnType<typeof useAnalyticsContext>)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.resetAllMocks()
  })

  it('records a period change only when a different period is selected', () => {
    const { result } = renderHook(() => useDashboardPage())
    expect(result.current.period).toBe('last-30-days')

    act(() => result.current.setPeriod('last-30-days'))
    act(() => result.current.setPeriod('last-7-days'))
    act(() => result.current.setPeriod('last-7-days'))

    expect(result.current.period).toBe('last-7-days')
    expect(useSalesAnalyticsQueryMock).toHaveBeenLastCalledWith('last-7-days')
    expect(recordDashboardObservationMock.mock.calls).toEqual([
      [{ event: 'dashboard_period_changed', period: 'last-7-days' }],
    ])
  })

  it('records one refresh for an update started twice and refetches both sources', async () => {
    const { result } = renderHook(() => useDashboardPage())

    let finishUpdate = () => {}
    salesRefetchMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishUpdate = resolve
      }),
    )
    let updates: Promise<unknown> = Promise.resolve()
    act(() => {
      updates = Promise.all([result.current.refresh(), result.current.refresh()])
    })
    expect(result.current.isRefreshing).toBe(true)

    await act(async () => {
      finishUpdate()
      await updates
    })
    expect(result.current.isRefreshing).toBe(false)

    expect(salesRefetchMock).toHaveBeenCalledOnce()
    expect(stockRefetchMock).toHaveBeenCalledOnce()
    expect(recordDashboardObservationMock.mock.calls).toEqual([
      [{ event: 'dashboard_refreshed', period: 'last-30-days' }],
    ])

    await act(async () => {
      await result.current.refresh()
    })
    expect(recorded('dashboard_refreshed')).toHaveLength(2)
  })

  it('records each opening of the coverage details and no closing', () => {
    const { result } = renderHook(() => useDashboardPage())

    act(() => result.current.handleCoverageOpenChange(true))
    expect(result.current.coverageOpen).toBe(true)
    act(() => result.current.handleCoverageOpenChange(true))
    act(() => result.current.handleCoverageOpenChange(false))
    expect(result.current.coverageOpen).toBe(false)
    act(() => result.current.handleCoverageOpenChange(true))

    const opening = [{ event: 'dashboard_cost_coverage_opened', period: 'last-30-days' }]
    expect(recordDashboardObservationMock.mock.calls).toEqual([opening, opening])
  })

  it('records the section and destination of a selected analysis link', () => {
    const { result } = renderHook(() => useDashboardPage())

    act(() =>
      result.current.handleDrillDown({
        section: 'stock_attention',
        destination: 'product_recipe',
      }),
    )

    expect(recordDashboardObservationMock.mock.calls).toEqual([
      [
        {
          event: 'dashboard_drill_down_selected',
          section: 'stock_attention',
          destination: 'product_recipe',
        },
      ],
    ])
  })

  it('distinguishes a source without data from a source with retained data', () => {
    setSales({ error: FAILURE })
    setStock({
      data: { items: [] } as unknown as StockQuery['data'],
      error: FAILURE,
      lastResponseAt: 500,
    })

    renderHook(() => useDashboardPage())

    expect(recordDashboardObservationMock.mock.calls).toEqual([
      [{ event: 'dashboard_source_unavailable', source: 'sales' }],
      [{ event: 'dashboard_stale_data_presented', source: 'stock' }],
    ])
  })

  it('counts a failure once until a later response recovers the source', () => {
    setSales({ error: FAILURE })
    const { result, rerender } = renderHook(() => useDashboardPage())
    const unavailable = () => recorded('dashboard_source_unavailable')

    setSales({ error: new Error('retry failed') })
    rerender()
    setSales({ error: null })
    rerender()
    setSales({ error: FAILURE })
    rerender()
    setStock({ error: FAILURE })
    rerender()
    setSales({ data: salesData(), lastResponseAt: 500 })
    act(() => result.current.setPeriod('today'))
    setSales({ error: FAILURE })
    act(() => result.current.setPeriod('last-30-days'))

    expect(unavailable().filter(({ source }) => source === 'sales')).toHaveLength(1)

    vi.setSystemTime(2000)
    setSales({ data: salesData(), lastResponseAt: 2000 })
    rerender()
    setSales({ error: FAILURE })
    act(() => result.current.setPeriod('today'))

    expect(unavailable().filter(({ source }) => source === 'sales')).toHaveLength(2)
    expect(unavailable().filter(({ source }) => source === 'stock')).toHaveLength(1)
  })

  it('records stale data again when the source recovered between two failures', () => {
    const data = { items: [] } as unknown as StockQuery['data']
    setStock({ data, error: FAILURE, lastResponseAt: 500 })
    const { rerender } = renderHook(() => useDashboardPage())

    vi.setSystemTime(3000)
    setStock({ data, error: FAILURE, lastResponseAt: 2000 })
    rerender()

    expect(recorded('dashboard_stale_data_presented')).toHaveLength(2)
  })

  it.each([
    { situation: 'uncovered sales', data: salesData(100) },
    { situation: 'an affected product', data: salesData(0, [{ name: 'Café' }]) },
  ])('records missing cost coverage once per period for $situation', ({ data }) => {
    setSales({ data })
    const { result } = renderHook(() => useDashboardPage())

    setSales({ data: salesData() })
    act(() => result.current.setPeriod('last-7-days'))
    setSales({ data })
    act(() => result.current.setPeriod('last-30-days'))

    expect(recorded('dashboard_cost_coverage_missing')).toEqual([
      { event: 'dashboard_cost_coverage_missing', period: 'last-30-days' },
    ])
  })

  it('records no missing coverage for a period without sales', () => {
    setSales({ data: salesData() })

    renderHook(() => useDashboardPage())

    expect(recordDashboardObservationMock).not.toHaveBeenCalled()
  })

  it('records a lasting condition again in a new Dashboard visit', () => {
    setSales({ error: FAILURE })
    setStock({ error: FAILURE })
    const firstVisit = renderHook(() => useDashboardPage())
    firstVisit.unmount()

    renderHook(() => useDashboardPage())

    expect(recorded('dashboard_source_unavailable')).toHaveLength(4)
  })

  it('does not repeat an event when React replays effects', () => {
    setSales({ data: salesData(100) })
    setStock({ error: FAILURE })

    renderHook(() => useDashboardPage(), { reactStrictMode: true })

    expect(recordDashboardObservationMock).toHaveBeenCalledTimes(2)
  })
  // The real query hooks, so the time they report for a source is exercised too.
  describe('with the real query hooks', () => {
    const getSalesMock = vi.fn()
    const getStockAttentionMock = vi.fn()
    let queryClient: QueryClient

    const succeeded = (body: unknown) => new RestResponse({ body })
    const failed = () => new RestResponse({ statusCode: 500 })

    function renderDashboardPage() {
      return renderHook(() => useDashboardPage(), {
        wrapper: ({ children }: { children: ReactNode }) =>
          createElement(QueryClientProvider, { client: queryClient }, children),
      })
    }

    beforeEach(() => {
      vi.useRealTimers()
      queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      useSalesAnalyticsQueryMock.mockImplementation(useActualSalesAnalyticsQuery)
      useStockAttentionQueryMock.mockImplementation(useActualStockAttentionQuery)
      useRestContextMock.mockReturnValue({
        analyticsService: {
          getSales: getSalesMock,
          getStockAttention: getStockAttentionMock,
        },
      } as unknown as ReturnType<typeof useRestContext>)
      getSalesMock.mockResolvedValue(succeeded(salesData()))
      getStockAttentionMock.mockResolvedValue(succeeded({ items: [] }))
    })

    afterEach(() => {
      queryClient.clear()
      vi.restoreAllMocks()
    })

    it('counts a sales failure again once another period shows the source recovered', async () => {
      let answerLastSevenDays = (_response: unknown) => {}
      const lastSevenDays = new Promise((resolve) => {
        answerLastSevenDays = resolve
      })
      getSalesMock.mockImplementation((period) =>
        period === 'last-7-days' ? lastSevenDays : Promise.resolve(failed()),
      )
      const nowMock = vi.spyOn(Date, 'now').mockReturnValue(1000)
      const { result } = renderDashboardPage()
      await waitFor(() =>
        expect(recorded('dashboard_source_unavailable')).toHaveLength(1),
      )

      act(() => result.current.setPeriod('last-7-days'))
      act(() => result.current.setPeriod('last-30-days'))
      nowMock.mockReturnValue(2000)
      answerLastSevenDays(succeeded(salesData()))
      await waitFor(() =>
        expect(
          queryClient.getQueryData(['analytics', 'sales', 'last-7-days']),
        ).toBeDefined(),
      )
      await act(() => result.current.refresh())

      await waitFor(() =>
        expect(recorded('dashboard_source_unavailable')).toHaveLength(2),
      )
    })

    it('counts stale stock again only after a successful response', async () => {
      const nowMock = vi.spyOn(Date, 'now').mockReturnValue(1000)
      const { result } = renderDashboardPage()
      await waitFor(() => expect(result.current.stock.data).toBeDefined())

      async function update(time: number, response: unknown) {
        nowMock.mockReturnValue(time)
        getStockAttentionMock.mockResolvedValue(response)
        await act(() => result.current.refresh())
      }
      await update(2000, failed())
      await waitFor(() => expect(result.current.stock.isStale).toBe(true))
      await update(3000, failed())
      expect(recorded('dashboard_stale_data_presented')).toHaveLength(1)

      await update(4000, succeeded({ items: [] }))
      await waitFor(() => expect(result.current.stock.isStale).toBe(false))
      await update(5000, failed())

      await waitFor(() =>
        expect(recorded('dashboard_stale_data_presented')).toHaveLength(2),
      )
    })
  })
})
