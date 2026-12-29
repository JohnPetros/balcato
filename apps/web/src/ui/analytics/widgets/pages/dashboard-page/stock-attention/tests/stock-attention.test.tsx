import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { StockAttention } from '@balcato/core/analytics/domain/structures'

import { ROUTES, productRecipeRoute, productStockRoute } from '@/constants/routes'
import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'

import { StockAttentionWidget } from '..'

vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, params, route, search: _search, ...props }: AnchorProps) => (
    <a href={ROUTES[route].replace('$productId', params?.productId ?? '')} {...props}>
      {children}
    </a>
  ),
}))

const ITEM = {
  kind: 'below-ideal',
  severity: 2,
  availableQuantity: 1,
  idealQuantity: 5,
  maximumProducibleQuantity: null,
}
const STOCK = {
  items: [
    { ...ITEM, productId: 'product-1', productName: 'Leite', destination: 'stock' },
    { ...ITEM, productId: 'product-2', productName: 'Bolo', destination: 'recipe' },
  ],
} as unknown as StockAttention

describe('StockAttentionWidget', () => {
  afterEach(cleanup)

  it.each([
    {
      name: 'Leite',
      href: productStockRoute('product-1'),
      destination: 'product_stock',
    },
    {
      name: 'Bolo',
      href: productRecipeRoute('product-2'),
      destination: 'product_recipe',
    },
  ])('reports the $destination link of $name', ({ name, href, destination }) => {
    const onDrillDownMock = vi.fn()
    render(<StockAttentionWidget stock={STOCK} onDrillDown={onDrillDownMock} />)

    const link = screen.getByRole('link', { name })
    fireEvent.click(link)

    expect(link.getAttribute('href')).toBe(href)
    expect(onDrillDownMock.mock.calls).toEqual([
      [{ section: 'stock_attention', destination }],
    ])
  })
})
