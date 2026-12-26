import type { OrderActivity } from '@balcato/core/pdv/domain/structures'
import type { OrdersRepository, PdvDatabase } from '@balcato/core/pdv/interfaces'
import type { MrpDatabase } from '@balcato/core/mrp/interfaces'
import type {
  AnalyticsInterval,
  AnalyticsSalesFact,
  AnalyticsSalesSourceTotals,
} from '@balcato/core/analytics/domain/structures'
import type { AnalyticsSalesFactsProvider } from '@balcato/core/analytics/interfaces'
import { ServiceUnavailableError } from '@balcato/core/shared/domain/errors'
import { Injectable, Logger } from '@nestjs/common'

@Injectable()
export class PdvAnalyticsSalesFactsProvider implements AnalyticsSalesFactsProvider {
  private readonly logger = new Logger(PdvAnalyticsSalesFactsProvider.name)

  constructor(
    private readonly pdvDatabase: PdvDatabase,
    private readonly mrpDatabase: MrpDatabase,
  ) {}

  async forEachBatch(
    input: Parameters<AnalyticsSalesFactsProvider['forEachBatch']>[0],
    consume: Parameters<AnalyticsSalesFactsProvider['forEachBatch']>[1],
  ): Promise<AnalyticsSalesSourceTotals | null> {
    if (!this.pdvDatabase.readSnapshot)
      throw new ServiceUnavailableError('A fonte de vendas não está disponível.')
    try {
      return await this.pdvDatabase.readSnapshot(async (repositories) => {
        const channels = await repositories.salesChannelsRepository.findMany(
          input.establishmentId,
        )
        const currentChannelIds = this.findCurrentIds(channels, input.establishmentId)
        let cursor: string | undefined
        do {
          const page = await repositories.ordersRepository.findActivityBatch({
            establishmentId: input.establishmentId,
            registrationStartAt: input.comparison.startAt,
            registrationEndAt: input.selected.endAt,
            cancellationStartAt: input.selected.startAt,
            cancellationEndAt: input.selected.endAt,
            ...(cursor ? { cursor } : {}),
            limit: 500,
          })
          if (page.activities.length > 0) {
            const productIds = [
              ...new Set(
                page.activities.flatMap((activity) =>
                  activity.lines.map((line) => line.productId),
                ),
              ),
            ]
            const currentProducts = await this.mrpDatabase.run((repositories) =>
              repositories.productsRepository.findManyByIds(
                input.establishmentId,
                productIds,
              ),
            )
            const currentProductIds = this.findCurrentIds(
              currentProducts,
              input.establishmentId,
            )
            await consume(
              page.activities.map((activity) =>
                this.toFact(activity, currentProductIds, currentChannelIds),
              ),
            )
          }
          cursor = page.nextCursor
        } while (cursor)

        return this.findSourceTotals(
          repositories.ordersRepository,
          input.establishmentId,
          input.selected,
        )
      })
    } catch (error) {
      if (error instanceof ServiceUnavailableError) throw error
      throw new ServiceUnavailableError('A fonte de vendas não está disponível.')
    }
  }

  private async findSourceTotals(
    ordersRepository: OrdersRepository,
    establishmentId: string,
    { startAt, endAt }: AnalyticsInterval,
  ): Promise<AnalyticsSalesSourceTotals | null> {
    try {
      const { totalCents, count } = await ordersRepository.findRegisteredTotals({
        establishmentId,
        startAt,
        endAt,
      })

      return { netSalesCents: totalCents, validOrders: count }
    } catch (error) {
      // The Drizzle message holds the query and its parameters, so only the class is logged.
      this.logger.error(
        `Analytics reconciliation comparison failed: ${Object(error).constructor.name}`,
      )
      return null
    }
  }

  private findCurrentIds(
    records: readonly { id: string; establishmentId: string }[],
    establishmentId: string,
  ): ReadonlySet<string> {
    return new Set(
      records
        .filter((record) => record.establishmentId === establishmentId)
        .map((record) => record.id),
    )
  }

  private toFact(
    activity: OrderActivity,
    currentProductIds: ReadonlySet<string>,
    currentChannelIds: ReadonlySet<string>,
  ): AnalyticsSalesFact {
    return {
      orderId: activity.orderId,
      registeredAt: activity.createdAt,
      status: activity.status,
      canceledAt: activity.canceledAt,
      totalCents: Math.round(activity.total * 100),
      channel: {
        snapshotId: activity.channel?.channelId ?? null,
        name: activity.channel?.name ?? 'Sem canal',
        currentId:
          activity.channel && currentChannelIds.has(activity.channel.channelId)
            ? activity.channel.channelId
            : null,
      },
      lines: activity.lines.map((line) => ({
        productSnapshotId: line.productId,
        productName: line.productName,
        currentProductId: currentProductIds.has(line.productId) ? line.productId : null,
        quantity: line.quantity,
        allocatedNetSalesCents: line.allocatedNetSalesCents,
        cogsCents: line.cogsCents,
      })),
    }
  }
}
