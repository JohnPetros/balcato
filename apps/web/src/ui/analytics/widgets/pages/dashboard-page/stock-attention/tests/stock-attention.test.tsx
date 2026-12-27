import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { StockAttention } from '@balcato/core/analytics/domain/structures'

import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'

import { StockAttentionWidget } from '..'

vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, params, route, search: _search, ...props }: AnchorProps) => (
    <a href={`#${route}/${params?.productId ?? ''}`} {...props}>
      {children}
    </a>
  ),
}))

const item = {
  kind: 'below-ideal',
  severity: 2,
  availableQuantity: 1,
  idealQuantity: 5,
  maximumProducibleQuantity: null,
}
const stock = {
  items: [
    { ...item, productId: 'product-1', productName: 'Leite', destination: 'stock' },
    { ...item, productId: 'product-2', productName: 'Bolo', destination: 'recipe' },
  ],
} as unknown as StockAttention

describe('StockAttentionWidget', () => {
  afterEach(cleanup)

  it.each([
    {
      name: 'Leite',
      href: '#productDetailsStock/product-1',
      destination: 'product_stock',
    },
    {
      name: 'Bolo',
      href: '#productDetailsRecipe/product-2',
      destination: 'product_recipe',
    },
  ])('reports the $destination link of $name', ({ name, href, destination }) => {
    const onDrillDown = vi.fn()
    render(<StockAttentionWidget stock={stock} onDrillDown={onDrillDown} />)

    const link = screen.getByRole('link', { name })
    fireEvent.click(link)

    expect(link.getAttribute('href')).toBe(href)
    expect(onDrillDown.mock.calls).toEqual([
      [{ section: 'stock_attention', destination }],
    ])
  })
})
