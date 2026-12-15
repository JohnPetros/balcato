import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ROUTES } from '@/constants/routes'
import { getRouter } from '@/router'

async function renderOnServer(path: string) {
  const router = getRouter()
  router.update({
    ...router.options,
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  await router.load()

  return renderToString(createElement(RouterProvider, { router }))
}

describe('useRootBody', () => {
  it.each([
    [ROUTES.root, 'landing-title'],
    [ROUTES.privacyPolicy, 'Política de Privacidade</h1>'],
    [ROUTES.termsOfUse, 'Termos de Uso</h1>'],
  ])(
    'sends the content and canonical URL of %s before hydration',
    async (path, content) => {
      const html = await renderOnServer(path)

      expect(html).toContain(content)
      expect(html).toContain(`rel="canonical" href="https://balcato.com.br${path}"`)
    },
  )

  it('leaves the login form out until the page can handle it', async () => {
    const html = await renderOnServer(ROUTES.login)

    expect(html).toContain('Entrar — Balcato')
    expect(html).not.toContain('<form')
  })
})
