import { createFileRoute } from '@tanstack/react-router'

import { PrivacyPolicyPage } from '@/ui/identity/widgets/pages/privacy-policy-page'
import { createPageHead } from '@/ui/shared/lib/create-page-head'

export const Route = createFileRoute('/privacy-policy/')({
  head: () =>
    createPageHead({
      title: 'Política de Privacidade — Balcato',
      description:
        'Entenda como os dados pessoais são utilizados no Balcato e como exercer seus direitos.',
      route: 'privacyPolicy',
    }),
  staticData: { isServerRendered: true },
  component: PrivacyPolicyPage,
})
