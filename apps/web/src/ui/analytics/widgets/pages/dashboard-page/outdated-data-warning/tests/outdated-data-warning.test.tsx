import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { OutdatedDataWarning } from '..'
import { useOutdatedDataWarning } from '../use-outdated-data-warning'

vi.mock('../use-outdated-data-warning', () => ({ useOutdatedDataWarning: vi.fn() }))

const useOutdatedDataWarningMock = vi.mocked(useOutdatedDataWarning)
const UPDATED_AT = new Date('2026-09-13T13:00:00Z')
const onRetry = vi.fn()

function renderWarning() {
  render(
    <OutdatedDataWarning
      message='Dados de estoque desatualizados.'
      updatedAt={UPDATED_AT}
      timeZone='America/Sao_Paulo'
      onRetry={onRetry}
    />,
  )
}

describe('OutdatedDataWarning', () => {
  beforeEach(() => {
    onRetry.mockReset()
    useOutdatedDataWarningMock.mockReset()
    useOutdatedDataWarningMock.mockReturnValue({ lastUpdate: 'hoje às 10:00' })
  })

  afterEach(cleanup)

  it('announces the message with the last successful update', () => {
    renderWarning()

    expect(screen.getByRole('status').textContent).toMatch(
      /^Dados de estoque desatualizados\. Última atualização bem-sucedida hoje às 10:00\.\s*Tentar novamente$/,
    )
    expect(useOutdatedDataWarningMock).toHaveBeenCalledWith({
      updatedAt: UPDATED_AT,
      timeZone: 'America/Sao_Paulo',
    })
  })

  it('leaves the time sentence out while the time is unknown', () => {
    useOutdatedDataWarningMock.mockReturnValue({ lastUpdate: undefined })

    renderWarning()

    expect(screen.getByRole('status').textContent).toMatch(
      /^Dados de estoque desatualizados\.\s*Tentar novamente$/,
    )
  })

  it('retries when the Manager asks', () => {
    renderWarning()

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(onRetry).toHaveBeenCalledOnce()
  })
})
