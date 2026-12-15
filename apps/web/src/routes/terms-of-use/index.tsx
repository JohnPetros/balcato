import { createFileRoute } from '@tanstack/react-router'

import { TermsOfUsePage } from '@/ui/identity/widgets/pages/terms-of-use-page'
import { createPageHead } from '@/ui/shared/lib/create-page-head'

export const Route = createFileRoute('/terms-of-use/')({
  head: () =>
    createPageHead({
      title: 'Termos de Uso — Balcato',
      description:
        'Conheça as condições de acesso ao Balcato e as responsabilidades de quem utiliza a plataforma.',
      route: 'termsOfUse',
    }),
  staticData: { isServerRendered: true },
  component: TermsOfUsePage,
})
