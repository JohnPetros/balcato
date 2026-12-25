import type { PaginationResponse } from '#shared/responses/pagination-response.ts'
import type { Order, OrderCreate } from '#pdv/domain/entities/order.ts'
import type { OrderActivity } from '#pdv/domain/structures/order-activity.ts'
import type { OrderCancellation } from '#pdv/domain/structures/order-cancellation.ts'
import type { OrderListParams } from '#pdv/domain/structures/order-list-params.ts'
import type { OrderTotals } from '#pdv/domain/structures/order-totals.ts'

export interface OrdersRepository {
  add(input: OrderCreate): Promise<Order>
  findById(establishmentId: string, orderId: string): Promise<Order | undefined>
  findByIdForUpdate(establishmentId: string, orderId: string): Promise<Order | undefined>
  findByIdempotencyKey(
    establishmentId: string,
    idempotencyKey: string,
  ): Promise<Order | undefined>
  findMany(input: OrderListParams): Promise<PaginationResponse<Order>>
  findActivityBatch(input: {
    establishmentId: string
    registrationStartAt: Date
    registrationEndAt: Date
    cancellationStartAt: Date
    cancellationEndAt: Date
    cursor?: string
    limit: number
  }): Promise<{ activities: readonly OrderActivity[]; nextCursor?: string }>
  /**
   * Totals of the registered orders created in [startAt, endAt). A failure leaves the
   * surrounding snapshot usable, so the caller may keep reading it.
   */
  findRegisteredTotals(input: {
    establishmentId: string
    startAt: Date
    endAt: Date
  }): Promise<OrderTotals>
  cancel(
    establishmentId: string,
    orderId: string,
    cancellation: OrderCancellation,
  ): Promise<Order>
}
