import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'

import type { AnchorProps } from '@/ui/shared/widgets/components/anchor'

import { ChannelPerformance } from '..'

vi.mock('@/ui/shared/widgets/components/anchor', () => ({
  Anchor: ({ children, params, route, search: _search, ...props }: AnchorProps) => (
    <a href={`#${route}/${params?.productId ?? ''}`} {...props}>
      {children}
    </a>
  ),
}))

const analytics = { channels: [] } as unknown as SalesAnalytics

describe('ChannelPerformance', () => {
  afterEach(cleanup)

  it('reports the sales channels link and keeps its destination', () => {
    const onDrillDown = vi.fn()
    render(<ChannelPerformance analytics={analytics} onDrillDown={onDrillDown} />)

    const link = screen.getByRole('link', { name: 'Ver canais de venda' })
    fireEvent.click(link)

    expect(link.getAttribute('href')).toBe('#salesChannels/')
    expect(onDrillDown.mock.calls).toEqual([
      [{ section: 'sales_channels', destination: 'sales_channels' }],
    ])
  })
})
