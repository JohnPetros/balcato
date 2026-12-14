import { Inject, Injectable } from '@nestjs/common'
import type { EmailProvider } from '@balcato/core/communication/interfaces'
import type { TelemetryProvider } from '@balcato/core/shared/interfaces'
import { UserInvitationPreparedEvent } from '@balcato/core/identity/domain/events'
import { renderUserInvitationEmail } from '@balcato/email/templates'
import { userInvitationPreparedEventSchema } from '@balcato/validation'
import { eventType, type InngestFunction } from 'inngest'

import { COMMUNICATION_PROVIDERS } from '@/communication/constants/communication-providers'
import { InngestClient } from '@/shared/messaging/inngest/inngest-client'
import { InngestJob } from '@/shared/messaging/inngest/inngest-job'
import { TELEMETRY } from '@/shared/provision/telemetry/sentry-telemetry-provider'

export const sendInvitationEmailEvent = eventType(UserInvitationPreparedEvent._NAME, {
  schema: userInvitationPreparedEventSchema,
})

@Injectable()
export class SendInvitationEmailJob extends InngestJob {
  static readonly ID = 'communication/send-invitation-email'
  readonly function: InngestFunction.Like

  constructor(
    @Inject(InngestClient) inngest: InngestClient,
    @Inject(COMMUNICATION_PROVIDERS.email) private readonly emailProvider: EmailProvider,
    @Inject(TELEMETRY) telemetry: TelemetryProvider,
  ) {
    super(inngest, telemetry)

    this.function = this.inngest.createFunction(
      {
        id: SendInvitationEmailJob.ID,
        retries: 5,
        triggers: [sendInvitationEmailEvent],
        onFailure: ({ event, error }) =>
          this.recordTerminalFailure(
            SendInvitationEmailJob.ID,
            event.data.run_id,
            event.data.event.ts,
            error,
          ),
      },
      async ({ event, step, runId }) => {
        const eventId = this.requireEventId(event.id)
        const data = userInvitationPreparedEventSchema.parse(event.data)

        const result = await step.run('send-invitation-email', async () => {
          const email = await renderUserInvitationEmail(data)
          return this.emailProvider.send({
            idempotencyKey: eventId,
            to: data.email,
            subject: email.subject,
            html: email.html,
          })
        })
        this.recordSuccessfulRun(SendInvitationEmailJob.ID, runId, event.ts)
        return result
      },
    )
  }

  private requireEventId(eventId: string | undefined): string {
    if (!eventId)
      throw new Error('O identificador do evento de comunicação é obrigatório')
    return eventId
  }
}
