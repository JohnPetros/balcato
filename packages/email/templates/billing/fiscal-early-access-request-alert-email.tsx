import { Heading, Text } from '@react-email/components'
import { render } from '@react-email/render'

import { EmailLayout } from '../identity/email-layout.js'

export type FiscalEarlyAccessRequestAlertEmailProps = {
  establishmentName: string
  requestedByName: string
  requestedByEmail: string
  nfceIssuanceLabel: string
  monthlySalesRangeLabel: string
  whatsapp?: string
  comment?: string
  accessStatusLabel: string
  requestedAtLabel: string
}

const notProvided = 'Não informado'
const footer = 'Esta é uma mensagem automática do Balcato.'

const headingStyle = {
  color: '#111827',
  fontSize: '24px',
  fontWeight: 700,
  letterSpacing: '-0.5px',
  lineHeight: '32px',
  margin: '0 0 20px',
}

const termStyle = {
  color: '#6B7280',
  fontSize: '13px',
  lineHeight: '20px',
  margin: 0,
}

const descriptionStyle = {
  color: '#111827',
  fontSize: '15px',
  lineHeight: '24px',
  margin: '0 0 12px',
  whiteSpace: 'pre-wrap' as const,
}

export const FiscalEarlyAccessRequestAlertEmail = Object.assign(
  (props: FiscalEarlyAccessRequestAlertEmailProps) => {
    const fields = [
      ['Loja', props.establishmentName],
      ['Gerente', props.requestedByName],
      ['E-mail', props.requestedByEmail],
      ['Emite NFC-e hoje', props.nfceIssuanceLabel],
      ['Vendas por mês', props.monthlySalesRangeLabel],
      ['WhatsApp', props.whatsapp ?? notProvided],
      ['Comentário', props.comment ?? notProvided],
      ['Situação do acesso', props.accessStatusLabel],
      ['Enviado em', props.requestedAtLabel],
    ]

    return (
      <EmailLayout
        footer={footer}
        preview={`${props.establishmentName} pediu acesso antecipado ao Balcato Fiscal`}
      >
        <Heading as='h1' style={headingStyle}>
          Novo pedido de acesso antecipado
        </Heading>
        <dl style={{ margin: 0 }}>
          {fields.map(([term, description]) => (
            <div key={term}>
              <dt>
                <Text style={termStyle}>{term}</Text>
              </dt>
              <dd style={{ margin: 0 }}>
                <Text style={descriptionStyle}>{description}</Text>
              </dd>
            </div>
          ))}
        </dl>
      </EmailLayout>
    )
  },
  {
    PreviewProps: {
      establishmentName: 'Gelato do Bairro',
      requestedByName: 'Carlo Mendes',
      requestedByEmail: 'carlo@gelatodobairro.com.br',
      nfceIssuanceLabel: 'Sim, com outro sistema',
      monthlySalesRangeLabel: '501 a 1.000',
      whatsapp: '(11) 98765-4321',
      comment: 'Quero emitir as notas do balcão.',
      accessStatusLabel: 'Em teste',
      requestedAtLabel: '20 de junho de 2026, 14:32 (horário de Brasília)',
    } satisfies FiscalEarlyAccessRequestAlertEmailProps,
  },
)

export const renderFiscalEarlyAccessRequestAlertEmail = async (
  props: FiscalEarlyAccessRequestAlertEmailProps,
) => {
  return {
    subject: `Novo pedido de acesso antecipado ao Balcato Fiscal — ${props.establishmentName}`,
    html: await render(<FiscalEarlyAccessRequestAlertEmail {...props} />),
  }
}

export default FiscalEarlyAccessRequestAlertEmail
