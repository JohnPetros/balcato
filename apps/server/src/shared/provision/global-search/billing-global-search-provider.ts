import { BillingAccessStrategy } from '@balcato/core/billing/domain/strategies'
import { BillingAccessLevel } from '@balcato/core/billing/domain/structures'
import type { SubscriptionsRepository } from '@balcato/core/billing/interfaces'
import type { BillingAccessProvider } from '@balcato/core/identity/interfaces'
import { Inject, Injectable } from '@nestjs/common'

import { BILLING_REPOSITORIES } from '@/billing/constants'
import { DatetimeProvider } from '@/shared/provision/datetime/datetime-provider'

@Injectable()
export class BillingGlobalSearchProvider implements BillingAccessProvider {
  private readonly accessStrategy = new BillingAccessStrategy()

  constructor(
    @Inject(BILLING_REPOSITORIES.subscriptions)
    private readonly subscriptionsRepository: SubscriptionsRepository,
    @Inject(DatetimeProvider)
    private readonly datetimeProvider: DatetimeProvider,
  ) {}

  async hasOperationalAccess(establishmentId: string): Promise<boolean> {
    const subscription =
      await this.subscriptionsRepository.findByEstablishmentId(establishmentId)
    const { level } = this.accessStrategy.execute({
      subscription,
      now: this.datetimeProvider.now(),
    })

    return level === BillingAccessLevel.Full
  }
}
