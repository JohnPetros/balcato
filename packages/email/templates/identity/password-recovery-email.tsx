import { render } from '@react-email/render'

import { EmailLayout } from './email-layout.js'
import { IdentityActionEmailContent } from './identity-action-email-content.js'

export type PasswordRecoveryEmailProps = {
  name: string
  actionUrl: string
  expiresAt: string
}

export const PasswordRecoveryEmail = Object.assign(
  ({ name, actionUrl, expiresAt }: PasswordRecoveryEmailProps) => {
    return (
      <EmailLayout preview='Redefina sua senha no Balcato'>
        <IdentityActionEmailContent
          actionLabel='Redefinir senha'
          actionUrl={actionUrl}
          description='Recebemos uma solicitação para redefinir a senha da sua conta Balcato.'
          expiresAt={expiresAt}
          heading='Redefina sua senha'
          name={name}
        />
      </EmailLayout>
    )
  },
  {
    PreviewProps: {
      name: 'Maria Silva',
      actionUrl: 'https://example.com/password-reset',
      expiresAt: '2026-09-10T21:00:00.000Z',
    } satisfies PasswordRecoveryEmailProps,
  },
)

export const renderPasswordRecoveryEmail = async (props: PasswordRecoveryEmailProps) => {
  return {
    subject: 'Redefina sua senha no Balcato',
    html: await render(<PasswordRecoveryEmail {...props} />),
  }
}

export default PasswordRecoveryEmail
