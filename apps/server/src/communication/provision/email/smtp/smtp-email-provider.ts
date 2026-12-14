import { Inject, Injectable, Optional } from '@nestjs/common'
import type {
  EmailDelivery,
  EmailMessage,
} from '@balcato/core/communication/domain/structures'
import { EmailDeliveryUnavailableError } from '@balcato/core/communication/domain/errors'
import type { EmailProvider } from '@balcato/core/communication/interfaces'
import nodemailer from 'nodemailer'

import { EnvProvider } from '@/shared/provision/env/env-provider'

type SmtpTransport = Pick<ReturnType<typeof nodemailer.createTransport>, 'sendMail'>

@Injectable()
export class SmtpEmailProvider implements EmailProvider {
  private readonly transport: SmtpTransport
  private readonly sender: string

  constructor(
    @Inject(EnvProvider) envProvider: EnvProvider,
    @Optional() transport?: SmtpTransport,
  ) {
    this.transport =
      transport ??
      nodemailer.createTransport({
        host: envProvider.get('SMTP_HOST'),
        port: envProvider.get('SMTP_PORT'),
        secure: false,
      })
    this.sender = envProvider.get('BALCATO_EMAIL_SENDER')
  }

  async send(message: EmailMessage): Promise<EmailDelivery> {
    const messageId = `<${message.idempotencyKey}@balcato.local>`

    try {
      const result = await this.transport.sendMail({
        from: this.sender,
        to: message.to,
        subject: message.subject,
        html: message.html,
        messageId,
      })

      return { providerMessageId: result.messageId ?? messageId }
    } catch {
      throw new EmailDeliveryUnavailableError()
    }
  }
}
