import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'

import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'

import { ProductPerformance } from '..'

vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, params, route, search: _search, ...props }: AnchorProps) => (
    <a href={`#${route}/${params?.productId ?? ''}`} {...props}>
      {children}
    </a>
  ),
}))

const product = {
  productSnapshotId: 'snapshot-1',
  name: 'Café',
  currentProductId: 'product-1',
  netSalesCents: 1000,
  quantity: 2,
  cogsCents: 400,
  marginPercentage: 60,
  coveragePercentage: 100,
}
const deletedProduct = {
  ...product,
  productSnapshotId: 'snapshot-2',
  name: 'Bolo',
  currentProductId: null,
}
const analytics = {
  products: { byNetSales: [product, deletedProduct], byQuantity: [product] },
} as unknown as SalesAnalytics

describe('ProductPerformance', () => {
  afterEach(cleanup)

  it('reports a ranked product link and keeps its destination', () => {
    const onDrillDown = vi.fn()
    render(<ProductPerformance analytics={analytics} onDrillDown={onDrillDown} />)

    const link = screen.getByRole('link', { name: 'Café' })
    fireEvent.click(link)

    expect(link.getAttribute('href')).toBe('#productDetails/product-1')
    expect(onDrillDown.mock.calls).toEqual([
      [{ section: 'product_ranking', destination: 'product_details' }],
    ])
  })

  it('offers no link for a deleted product', () => {
    const onDrillDown = vi.fn()
    render(<ProductPerformance analytics={analytics} onDrillDown={onDrillDown} />)

    fireEvent.click(screen.getByText('Bolo'))

    expect(screen.queryByRole('link', { name: 'Bolo' })).toBeNull()
    expect(onDrillDown).not.toHaveBeenCalled()
  })
})
