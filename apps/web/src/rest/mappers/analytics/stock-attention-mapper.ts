import type { StockAttention } from '@balcato/core/analytics/domain/structures'

export type StockAttentionJson = Omit<StockAttention, 'updatedAt'> & { updatedAt: string }

export const stockAttentionMapper = (value: StockAttentionJson): StockAttention => ({
  ...value,
  updatedAt: new Date(value.updatedAt),
})
