import { createFileRoute } from '@tanstack/react-router'

import { sanitizeReturnTo } from '@/middlewares/sanitize-return-to'
import { LoginPage } from '@/ui/identity/widgets/pages/login-page'
import { createPageHead } from '@/ui/shared/lib/create-page-head'

type LoginSearch = {
  returnTo?: string
}

export const Route = createFileRoute('/login/')({
  validateSearch(search: Record<string, unknown>): LoginSearch {
    return { returnTo: sanitizeReturnTo(search.returnTo) }
  },
  head: () =>
    createPageHead({
      title: 'Entrar — Balcato',
      description:
        'Entre no Balcato para acompanhar vendas, estoque e produção da sua sorveteria ou loja de açaí.',
      route: 'login',
    }),
  component: LoginRoute,
})

function LoginRoute() {
  const { returnTo } = Route.useSearch()

  return <LoginPage returnTo={returnTo} />
}
