import { Get, Inject } from '@nestjs/common'
import type { Account } from '@balcato/core/identity/domain/entities'
import { GetStockAttentionUseCase } from '@balcato/core/analytics/use-cases'
import type {
  AnalyticsContextProvider,
  AnalyticsStockFactsProvider,
} from '@balcato/core/analytics/interfaces'
import type { DatetimeProvider } from '@balcato/core/shared/interfaces'
import { AnalyticsController } from '@/analytics/decorators/analytics-controller'
import { ANALYTICS_PROVIDERS } from '@/analytics/constants'
import { CurrentAccount, RequiredProfiles } from '@/identity/decorators'
import { UserProfile } from '@balcato/core/identity/domain/structures'
import { StockAttentionResponseDto } from '../dtos'

@AnalyticsController()
export class GetStockAttentionController {
  private readonly useCase: GetStockAttentionUseCase

  constructor(
    @Inject(ANALYTICS_PROVIDERS.context) context: AnalyticsContextProvider,
    @Inject(ANALYTICS_PROVIDERS.stockFacts) facts: AnalyticsStockFactsProvider,
    @Inject(ANALYTICS_PROVIDERS.datetime) datetimeProvider: DatetimeProvider,
  ) {
    this.useCase = new GetStockAttentionUseCase(context, facts, datetimeProvider)
  }

  @Get('stock-attention')
  @RequiredProfiles([UserProfile.Manager])
  async handle(@CurrentAccount() actor: Account): Promise<StockAttentionResponseDto> {
    const result = await this.useCase.execute({
      actor: {
        userId: actor.id,
        establishmentId: actor.establishmentId,
        profile: actor.profile === UserProfile.Manager ? 'manager' : 'operator',
      },
    })
    return StockAttentionResponseDto.from(result)
  }
}
