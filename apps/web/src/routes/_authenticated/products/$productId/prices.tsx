import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from 'react'

import { productPricingSearchSchema } from '@balcato/validation'

import { ProductPricingSlot } from '@/ui/mrp/widgets/slots/product-pricing-slot'

export const Route = createFileRoute('/_authenticated/products/$productId/prices')({
  validateSearch: productPricingSearchSchema,
  component: ProductPricesRoute,
})

function ProductPricesRoute() {
  const { productId } = Route.useParams()
  const { focus } = Route.useSearch()

  useEffect(() => {
    if (!focus) return

    function findPricingSection() {
      // The sale packagings card is identified by the focus value itself, so its title
      // can change (for example, with the number of brands) without breaking the link.
      if (focus === 'sale-packagings') return document.getElementById(focus)

      return Array.from(document.querySelectorAll<HTMLElement>('h2'))
        .find((heading) => heading.textContent?.trim() === 'Tamanhos e preços')
        ?.closest('section')
    }

    function focusPricingSection() {
      const section = findPricingSection()
      if (!section) return false

      section.tabIndex = -1
      section.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'auto'
          : 'smooth',
        block: 'start',
      })
      section.focus({ preventScroll: true })
      return true
    }

    if (focusPricingSection()) return

    const observer = new MutationObserver(() => {
      if (focusPricingSection()) observer.disconnect()
    })
    observer.observe(document.body, { childList: true, subtree: true })

    return () => observer.disconnect()
  }, [focus])

  return <ProductPricingSlot productId={productId} />
}
