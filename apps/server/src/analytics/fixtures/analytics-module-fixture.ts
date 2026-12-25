import type { INestApplication } from '@nestjs/common'
import type { TestingModuleBuilder } from '@nestjs/testing'
import type { AnalyticsReconciliationFailuresRepository } from '@balcato/core/analytics/interfaces'
import { SubscriptionFaker } from '@balcato/core/billing/domain/entities/fakers'
import type { SubscriptionsRepository } from '@balcato/core/billing/interfaces'
import type { OrdersRepository } from '@balcato/core/pdv/interfaces'
import { sql } from 'drizzle-orm'

import { BillingModule } from '@/billing/billing.module'
import { BILLING_REPOSITORIES } from '@/billing/constants'
import { IdentityModule } from '@/identity/identity.module'
import { IDENTITY_PROVIDERS } from '@/identity/constants'
import { IdentitySeeder } from '@/identity/database/identity-seeder'
import { BetterAuthFixture } from '@/identity/fixtures/better-auth-fixture'
import { BetterAuthSessionIssuer } from '@/identity/provision/auth'
import { PDV_REPOSITORIES } from '@/pdv/constants'
import { PdvSeeder, type PdvSeed } from '@/pdv/database/pdv-seeder'
import { DrizzleClient } from '@/shared/database/drizzle/drizzle-client'
import { InngestModule } from '@/shared/messaging/inngest/inngest.module'
import { SharedModule } from '@/shared/shared.module'

import { AnalyticsModule } from '@/analytics/analytics.module'
import { ANALYTICS_REPOSITORIES } from '@/analytics/constants'
import { RestFixture } from '@/shared/rest/tests/rest-fixture'

const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000

export class AnalyticsModuleFixture {
  private constructor(private readonly restFixture: RestFixture) {}

  static async register(options: { auth: BetterAuthFixture }) {
    const builderSetup = (builder: TestingModuleBuilder) => {
      builder
        .overrideProvider(IDENTITY_PROVIDERS.authIdentity)
        .useValue(options.auth)
        .overrideProvider(IDENTITY_PROVIDERS.onboardingIdentity)
        .useValue(options.auth)
        .overrideProvider(IDENTITY_PROVIDERS.userAccessIdentity)
        .useValue(options.auth)
        .overrideProvider(IDENTITY_PROVIDERS.betterAuthSessionVerifier)
        .useValue(options.auth)
        .overrideProvider(BetterAuthSessionIssuer)
        .useValue(options.auth)
      return builder
    }

    const imports = [
      SharedModule,
      IdentityModule,
      BillingModule,
      AnalyticsModule,
      InngestModule.forRoot({ functions: [] }),
    ]

    return new AnalyticsModuleFixture(
      await RestFixture.register({ imports }, builderSetup),
    )
  }

  get app(): INestApplication {
    return this.restFixture.app
  }

  get subscriptions(): SubscriptionsRepository {
    return this.restFixture.get(BILLING_REPOSITORIES.subscriptions)
  }

  get orders(): OrdersRepository {
    return this.restFixture.get(PDV_REPOSITORIES.orders)
  }

  get reconciliationFailures(): AnalyticsReconciliationFailuresRepository {
    return this.restFixture.get(ANALYTICS_REPOSITORIES.reconciliationFailures)
  }

  async seedSales(seed: PdvSeed) {
    await this.restFixture.get<PdvSeeder>(PdvSeeder).run(seed)
  }

  /**
   * Makes PostgreSQL reject every new reconciliation failure, so the real repository meets a
   * real error. Returns the cleanup that removes the trigger.
   */
  async rejectReconciliationFailures(): Promise<() => Promise<void>> {
    const database = this.restFixture.get<DrizzleClient>(DrizzleClient).requireDatabase()
    await database.execute(sql`
      CREATE OR REPLACE FUNCTION test_reject_reconciliation_failures()
      RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'forced insert failure';
      END;
      $$ LANGUAGE plpgsql
    `)
    await database.execute(sql`
      CREATE TRIGGER test_reject_reconciliation_failures
      BEFORE INSERT ON analytics_reconciliation_failures
      FOR EACH ROW EXECUTE FUNCTION test_reject_reconciliation_failures()
    `)
    return async () => {
      await database.execute(
        sql`DROP FUNCTION IF EXISTS test_reject_reconciliation_failures() CASCADE`,
      )
    }
  }

  async seedAccounts(accounts: Parameters<IdentitySeeder['run']>[0]) {
    await this.restFixture.get<IdentitySeeder>(IdentitySeeder).run(accounts)

    for (const { id } of accounts.establishments) {
      await this.subscriptions.add(
        SubscriptionFaker.fake({
          establishmentId: id,
          trialStartedAt: new Date(),
          trialEndsAt: new Date(Date.now() + TRIAL_DURATION_MS),
        }),
      )
    }
  }

  resetDatabase() {
    return this.restFixture.resetDatabase()
  }

  async close() {
    await this.restFixture.close()
  }
}
