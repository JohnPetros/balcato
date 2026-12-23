import type { ResaleConfigurationsRepository } from '@balcato/core/mrp/interfaces'
import { Injectable } from '@nestjs/common'

import { DrizzleRepository } from '@/shared/database/drizzle/drizzle-repository'
import { resaleConfigurationModel } from '@/mrp/database/drizzle/models/resale-configuration-model'

/** Kept so the seeder can empty the unread table until a later release drops it. */
@Injectable()
export class DrizzleResaleConfigurationsRepository
  extends DrizzleRepository
  implements ResaleConfigurationsRepository
{
  async removeAll(): Promise<void> {
    await this.database.delete(resaleConfigurationModel)
  }
}
