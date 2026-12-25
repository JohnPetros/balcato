import { AnalyticsAffectedProductResponseDto } from './analytics-affected-product-response.dto'
import { AnalyticsComparisonResponseDto } from './analytics-comparison-response.dto'

export class AnalyticsMarginResponseDto {
  coveredNetSalesCents!: number
  cogsCents!: number
  grossMarginCents!: number | null
  grossMarginPercentage!: number | null
  comparison!: AnalyticsComparisonResponseDto | null
  coveragePercentage!: number
  uncoveredNetSalesCents!: number
  affectedProducts!: AnalyticsAffectedProductResponseDto[]
}
