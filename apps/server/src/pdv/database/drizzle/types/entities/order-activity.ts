import type { DrizzleOrder } from '@/pdv/database/drizzle/types/entities/order'
import type { DrizzleOrderLine } from '@/pdv/database/drizzle/types/entities/order-line'

export type DrizzleOrderActivity = Pick<
  DrizzleOrder,
  'id' | 'createdAt' | 'status' | 'canceledAt' | 'total' | 'channelId' | 'channelName'
>
export type DrizzleOrderActivityLine = Pick<
  DrizzleOrderLine,
  | 'orderId'
  | 'productId'
  | 'productName'
  | 'quantity'
  | 'allocatedNetSalesCents'
  | 'cogsCents'
>
