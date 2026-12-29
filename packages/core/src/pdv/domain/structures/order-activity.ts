import type { OrderStatus } from '#pdv/domain/structures/order-status.ts'
import type { SalesChannelSnapshot } from '#pdv/domain/structures/sales-channel-snapshot.ts'

/** Lean read of an existing order, identified by `orderId`. */
export type OrderActivity = {
  readonly orderId: string
  readonly createdAt: Date
  readonly status: OrderStatus
  readonly canceledAt: Date | null
  readonly total: number
  readonly channel: Pick<SalesChannelSnapshot, 'channelId' | 'name'> | null
  readonly lines: readonly {
    readonly productId: string
    readonly productName: string
    readonly quantity: number
    readonly allocatedNetSalesCents: number
    readonly cogsCents: number | null
  }[]
}
