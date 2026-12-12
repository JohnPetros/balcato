import { Module } from '@nestjs/common'

import {
  CreateInProductNotificationsJob,
  SendFiscalEarlyAccessAlertEmailJob,
  SendInvitationEmailJob,
  SendOnboardingConfirmationEmailJob,
  SendPasswordRecoveryEmailJob,
} from '@/communication/messaging/inngest/jobs'
import { CommunicationDatabaseModule } from '@/communication/database'
import { CommunicationProvisionModule } from '@/communication/provision/communication-provision.module'
import { ProvisionModule } from '@/shared/provision/provision.module'
import { NotificationAudienceModule } from '@/shared/provision/notification-audience'
import { SharedMessagingModule } from '@/shared/messaging/shared-messaging.module'

@Module({
  imports: [
    CommunicationDatabaseModule,
    CommunicationProvisionModule,
    ProvisionModule,
    NotificationAudienceModule,
    SharedMessagingModule,
  ],
  providers: [
    CreateInProductNotificationsJob,
    SendInvitationEmailJob,
    SendOnboardingConfirmationEmailJob,
    SendPasswordRecoveryEmailJob,
    SendFiscalEarlyAccessAlertEmailJob,
  ],
  exports: [
    CreateInProductNotificationsJob,
    SendInvitationEmailJob,
    SendOnboardingConfirmationEmailJob,
    SendPasswordRecoveryEmailJob,
    SendFiscalEarlyAccessAlertEmailJob,
  ],
})
export class CommunicationMessagingModule {}
