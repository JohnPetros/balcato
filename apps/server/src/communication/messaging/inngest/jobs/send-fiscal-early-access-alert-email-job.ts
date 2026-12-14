import { Inject, Injectable } from '@nestjs/common'
import { FiscalEarlyAccessRequestedEvent } from '@balcato/core/billing/domain/events'
import type { BillingAccessStatus } from '@balcato/core/billing/domain/structures'
import type { EmailProvider } from '@balcato/core/communication/interfaces'
import type { TelemetryProvider } from '@balcato/core/shared/interfaces'
import { renderFiscalEarlyAccessRequestAlertEmail } from '@balcato/email/templates'
import { fiscalEarlyAccessRequestedEventSchema } from '@balcato/validation'
import { eventType, type InngestFunction } from 'inngest'

import { COMMUNICATION_PROVIDERS } from '@/communication/constants/communication-providers'
import { InngestClient } from '@/shared/messaging/inngest/inngest-client'
import { InngestJob } from '@/shared/messaging/inngest/inngest-job'
import { EnvProvider } from '@/shared/provision/env/env-provider'
import { TELEMETRY } from '@/shared/provision/telemetry/sentry-telemetry-provider'

export const sendFiscalEarlyAccessAlertEmailEvent = eventType(
  FiscalEarlyAccessRequestedEvent._NAME,
  { schema: fiscalEarlyAccessRequestedEventSchema },
)

const NFCE_ISSUANCE_LABELS = {
  'other-system': 'Sim, com outro sistema',
  manual: 'Sim, à mão',
  'not-yet-needed': 'Ainda não, mas preciso',
  unsure: 'Não sei',
} as const

const MONTHLY_SALES_RANGE_LABELS = {
  'up-to-500': 'Até 500',
  '501-to-1000': '501 a 1.000',
  '1001-to-3000': '1.001 a 3.000',
  'over-3000': 'Mais de 3.000',
} as const

const ACCESS_STATUS_LABELS: Record<BillingAccessStatus, string> = {
  pending: 'Acesso pendente',
  trial: 'Em teste',
  'initial-payment-pending': 'Pagamento inicial pendente',
  active: 'Ativa',
  'grace-period': 'Em carência',
  'cancellation-scheduled': 'Cancelamento agendado',
  blocked: 'Bloqueada',
  'deletion-scheduled': 'Exclusão agendada',
  deleted: 'Excluída',
}

const SHOP_TEAM_TIME_ZONE = 'America/Sao_Paulo'

function formatRequestedAt(value: string) {
  const requestedAt = new Date(value)
  const date = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeZone: SHOP_TEAM_TIME_ZONE,
  }).format(requestedAt)
  const time = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    timeZone: SHOP_TEAM_TIME_ZONE,
  }).format(requestedAt)

  return `${date}, ${time} (horário de Brasília)`
}

function formatWhatsapp(digits: string) {
  return digits.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3')
}

@Injectable()
export class SendFiscalEarlyAccessAlertEmailJob extends InngestJob {
  static readonly ID = 'communication/send-fiscal-early-access-alert-email'
  readonly function: InngestFunction.Like

  constructor(
    @Inject(InngestClient) inngest: InngestClient,
    @Inject(COMMUNICATION_PROVIDERS.email) private readonly emailProvider: EmailProvider,
    @Inject(EnvProvider) private readonly envProvider: EnvProvider,
    @Inject(TELEMETRY) telemetry: TelemetryProvider,
  ) {
    super(inngest, telemetry)

    this.function = this.inngest.createFunction(
      {
        id: SendFiscalEarlyAccessAlertEmailJob.ID,
        retries: 5,
        triggers: [sendFiscalEarlyAccessAlertEmailEvent],
        onFailure: ({ event, error }) =>
          this.recordTerminalFailure(
            SendFiscalEarlyAccessAlertEmailJob.ID,
            event.data.run_id,
            event.data.event.ts,
            error,
          ),
      },
      async ({ event, step, runId }) => {
        if (!event.id)
          throw new Error('O identificador do evento de comunicação é obrigatório')
        const data = fiscalEarlyAccessRequestedEventSchema.parse(event.data)

        const result = await step.run(
          'send-fiscal-early-access-alert-email',
          async () => {
            const email = await renderFiscalEarlyAccessRequestAlertEmail({
              establishmentName: data.establishmentName,
              requestedByName: data.requestedByName,
              requestedByEmail: data.requestedByEmail,
              nfceIssuanceLabel: NFCE_ISSUANCE_LABELS[data.nfceIssuance],
              monthlySalesRangeLabel: MONTHLY_SALES_RANGE_LABELS[data.monthlySalesRange],
              whatsapp: data.whatsapp && formatWhatsapp(data.whatsapp),
              comment: data.comment,
              accessStatusLabel: ACCESS_STATUS_LABELS[data.accessStatus],
              requestedAtLabel: formatRequestedAt(data.requestedAt),
            })
            return this.emailProvider.send({
              idempotencyKey: event.id,
              to: this.envProvider.get('BALCATO_TEAM_ALERT_EMAIL'),
              subject: email.subject,
              html: email.html,
            })
          },
        )
        this.recordSuccessfulRun(SendFiscalEarlyAccessAlertEmailJob.ID, runId, event.ts)
        return result
      },
    )
  }
}
