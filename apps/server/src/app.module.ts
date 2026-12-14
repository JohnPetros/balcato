import { Module } from '@nestjs/common'
import { ScheduleModule } from '@nestjs/schedule'
import { serverEnvSchema } from '@balcato/validation'

import { BillingModule } from '@/billing/billing.module'
import {
  ApplyBillingProviderEventJob,
  ExpireBillingCheckoutJob,
  StartTrialJob,
} from '@/billing/messaging/inngest/jobs'
import { CommunicationModule } from '@/communication/communication.module'
import { CreateInProductNotificationsJob } from '@/communication/messaging/inngest/jobs'
import { IdentityModule } from '@/identity/identity.module'
import { MrpModule } from '@/mrp/mrp.module'
import { PdvModule } from '@/pdv/pdv.module'
import { SharedDatabaseModule } from '@/shared/database/drizzle/database.module'
import { InngestModule } from '@/shared/messaging/inngest/inngest.module'
import { ProvisionModule } from '@/shared/provision/provision.module'
import { SharedModule } from '@/shared/shared.module'
import {
  SendFiscalEarlyAccessAlertEmailJob,
  SendInvitationEmailJob,
  SendOnboardingConfirmationEmailJob,
  SendPasswordRecoveryEmailJob,
} from '@/communication/messaging/inngest/jobs'
import { ExpireIceCreamShopOnboardingsJob } from '@/identity/messaging/inngest/jobs'
import { RevalidateCombosForProductJob } from '@/pdv/messaging/inngest/jobs'
import { SharedMessagingModule } from '@/shared/messaging/shared-messaging.module'
import { AnalyticsModule } from '@/analytics/analytics.module'

serverEnvSchema.shape.BALCATO_SERVER_APP_MODE.parse(process.env.BALCATO_SERVER_APP_MODE)

@Module({
  imports: [
    SharedModule,
    SharedDatabaseModule,
    SharedMessagingModule,
    ScheduleModule.forRoot(),
    ProvisionModule,
    IdentityModule,
    BillingModule,
    MrpModule,
    PdvModule,
    CommunicationModule,
    AnalyticsModule,
    InngestModule.forRoot({
      functions: [
        SendInvitationEmailJob,
        SendOnboardingConfirmationEmailJob,
        SendPasswordRecoveryEmailJob,
        SendFiscalEarlyAccessAlertEmailJob,
        CreateInProductNotificationsJob,
        ExpireIceCreamShopOnboardingsJob,
        RevalidateCombosForProductJob,
        StartTrialJob,
        ApplyBillingProviderEventJob,
        ExpireBillingCheckoutJob,
      ],
    }),
  ],
})
export class AppModule {}
