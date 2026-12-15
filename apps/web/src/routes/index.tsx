import { createFileRoute } from '@tanstack/react-router'

import { LandingPage } from '@/ui/identity/widgets/pages/landing-page'
import { createPageHead } from '@/ui/shared/lib/create-page-head'

export const Route = createFileRoute('/')({
  head: () =>
    createPageHead({
      title: 'Sistema para sorveteria e açaí: vendas e estoque — Balcato',
      description:
        'Sistema para sorveterias e lojas de açaí: vendas, estoque, receitas e produção em um só lugar. R$ 99,90/mês. Teste grátis por 14 dias, sem cartão.',
      route: 'root',
    }),
  staticData: { isServerRendered: true },
  component: LandingPage,
})
