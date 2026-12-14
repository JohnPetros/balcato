import type {
  AnalyticsPeriod,
  SalesAnalytics,
  StockAttention,
} from '@balcato/core/analytics/domain/structures'
import type { AnalyticsService as CoreAnalyticsService } from '@balcato/core/analytics/interfaces'
import type { RestClient } from '@balcato/core/shared/interfaces'
import { RestResponse } from '@balcato/core/shared/responses/rest-response'

import {
  salesAnalyticsMapper,
  type SalesAnalyticsJson,
  stockAttentionMapper,
  type StockAttentionJson,
} from '@/rest/mappers/analytics'

export const AnalyticsService = (restClient: RestClient): CoreAnalyticsService => ({
  async getSales(period: AnalyticsPeriod) {
    const response = await restClient.get<SalesAnalyticsJson>(
      `/analytics/sales?period=${encodeURIComponent(period)}`,
    )
    if (!response.isSuccessful) return response as unknown as RestResponse<SalesAnalytics>
    return new RestResponse({
      body: salesAnalyticsMapper(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },
  async getStockAttention() {
    const response = await restClient.get<StockAttentionJson>(
      '/analytics/stock-attention',
    )
    if (!response.isSuccessful) return response as unknown as RestResponse<StockAttention>
    return new RestResponse({
      body: stockAttentionMapper(response.body),
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },
})
