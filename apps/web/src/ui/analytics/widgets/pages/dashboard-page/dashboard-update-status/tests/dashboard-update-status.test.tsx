import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { IconProps } from '@/ui/shared/widgets/components/icon'

import { DashboardUpdateStatus } from '..'
import { useDashboardUpdateStatus } from '../use-dashboard-update-status'

vi.mock('../use-dashboard-update-status', () => ({ useDashboardUpdateStatus: vi.fn() }))
vi.mock('@/ui/shared/widgets/components/icon', () => ({
  Icon: ({ name }: IconProps) => <span data-testid={`icon-${name}`} />,
}))

const useDashboardUpdateStatusMock = vi.mocked(useDashboardUpdateStatus)

describe('DashboardUpdateStatus', () => {
  beforeEach(() => {
    useDashboardUpdateStatusMock.mockReturnValue({
      status: 'updated',
      label: 'Atualizado hoje às 10:00',
    })
  })

  afterEach(cleanup)

  it('shows the update time with the check icon after a successful load', () => {
    render(<DashboardUpdateStatus analytics={undefined} isLoading={false} />)

    expect(screen.getByText('Atualizado hoje às 10:00').textContent).toBe(
      'Atualizado hoje às 10:00',
    )
    expect(screen.queryByTestId('icon-circle-check')).not.toBeNull()
    expect(screen.queryByText('Ainda não atualizado')).toBeNull()
  })

  it('shows a silent placeholder without text or check icon during the first load', () => {
    useDashboardUpdateStatusMock.mockReturnValue({
      status: 'loading',
      label: undefined,
    })
    const { container } = render(
      <DashboardUpdateStatus analytics={undefined} isLoading />,
    )

    const line = container.firstElementChild
    expect(line?.getAttribute('aria-hidden')).toBe('true')
    expect(line?.childElementCount).toBe(1)
    expect(container.textContent).toBe('')
    expect(screen.queryByTestId('icon-circle-check')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('claims no update and shows no check icon when sales never loaded', () => {
    useDashboardUpdateStatusMock.mockReturnValue({
      status: 'never-updated',
      label: undefined,
    })
    render(<DashboardUpdateStatus analytics={undefined} isLoading={false} />)

    expect(screen.getByText('Ainda não atualizado').textContent).toBe(
      'Ainda não atualizado',
    )
    expect(screen.queryByText(/^Atualizado/)).toBeNull()
    expect(screen.queryByTestId('icon-circle-check')).toBeNull()
  })
})
