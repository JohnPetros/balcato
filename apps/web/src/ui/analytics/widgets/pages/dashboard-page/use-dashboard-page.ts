import { useRef, useState } from 'react'
import type { AnalyticsPeriod } from '@balcato/core/analytics/domain/structures'

import { useSalesAnalyticsQuery } from '@/ui/analytics/hooks/use-sales-analytics-query'
import { useStockAttentionQuery } from '@/ui/analytics/hooks/use-stock-attention-query'

import { useDashboardTelemetry } from './use-dashboard-telemetry'

export function useDashboardPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('last-30-days')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [coverageOpen, setCoverageOpen] = useState(false)
  const isRefreshPendingRef = useRef(false)
  const sales = useSalesAnalyticsQuery(period)
  const stock = useStockAttentionQuery()
  const { recordPeriodChange, recordRefresh, recordCoverageOpened, recordDrillDown } =
    useDashboardTelemetry({ period, sales, stock })

  async function refresh() {
    if (isRefreshPendingRef.current) return
    isRefreshPendingRef.current = true
    setIsRefreshing(true)
    recordRefresh()
    try {
      await Promise.all([sales.refetch(), stock.refetch()])
    } finally {
      isRefreshPendingRef.current = false
      setIsRefreshing(false)
    }
  }

  function changePeriod(nextPeriod: AnalyticsPeriod) {
    if (nextPeriod === period) return
    setPeriod(nextPeriod)
    recordPeriodChange(nextPeriod)
  }

  function handleCoverageOpenChange(isOpen: boolean) {
    setCoverageOpen(isOpen)
    if (isOpen && !coverageOpen) recordCoverageOpened()
  }

  return {
    period,
    sales,
    stock,
    isRefreshing: isRefreshing || sales.isRefreshing || stock.isRefreshing,
    coverageOpen,
    setPeriod: changePeriod,
    refresh,
    handleCoverageOpenChange,
    handleDrillDown: recordDrillDown,
  }
}
