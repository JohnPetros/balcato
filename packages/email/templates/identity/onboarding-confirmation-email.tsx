import { render } from '@react-email/render'

import { EmailLayout } from './email-layout.js'
import { IdentityActionEmailContent } from './identity-action-email-content.js'

export type OnboardingConfirmationEmailProps = {
  name: string
  actionUrl: string
  expiresAt: string
}

export const OnboardingConfirmationEmail = Object.assign(
  ({ name, actionUrl, expiresAt }: OnboardingConfirmationEmailProps) => {
    return (
      <EmailLayout preview='Confirme seu cadastro no Balcato'>
        <IdentityActionEmailContent
          actionLabel='Confirmar cadastro'
          actionUrl={actionUrl}
          description='Seu cadastro no Balcato está quase pronto. Confirme seu endereço de e-mail para continuar.'
          expiresAt={expiresAt}
          heading='Confirme seu cadastro'
          name={name}
        />
      </EmailLayout>
    )
  },
  {
    PreviewProps: {
      name: 'Maria Silva',
      actionUrl: 'https://example.com/onboarding/confirm',
      expiresAt: '2026-09-10T21:00:00.000Z',
    } satisfies OnboardingConfirmationEmailProps,
  },
)

export const renderOnboardingConfirmationEmail = async (
  props: OnboardingConfirmationEmailProps,
) => {
  return {
    subject: 'Confirme seu cadastro no Balcato',
    html: await render(<OnboardingConfirmationEmail {...props} />),
  }
}

export default OnboardingConfirmationEmail
