import { ROUTES, type RouteName } from '@/constants/routes'

// Canonical and preview URLs must be absolute and always name the production site.
const SITE_URL = 'https://balcato.com.br'
const PREVIEW_IMAGE = {
  path: '/images/landing/order-preview-desktop.png',
  width: '1248',
  height: '1135',
  alt: 'Prévia de um pedido no Balcato, com dados ilustrativos',
}

export type PageHeadOptions = {
  title: string
  description: string
  route: RouteName
}

export function createPageHead({ title, description, route }: PageHeadOptions) {
  const url = new URL(ROUTES[route], SITE_URL).href

  return {
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'Balcato' },
      { property: 'og:locale', content: 'pt_BR' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: new URL(PREVIEW_IMAGE.path, SITE_URL).href },
      { property: 'og:image:width', content: PREVIEW_IMAGE.width },
      { property: 'og:image:height', content: PREVIEW_IMAGE.height },
      { property: 'og:image:alt', content: PREVIEW_IMAGE.alt },
      { name: 'twitter:card', content: 'summary' },
    ],
    links: [{ rel: 'canonical', href: url }],
  }
}
