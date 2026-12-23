import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SalePackagingFaker } from '@balcato/core/mrp/domain/entities/fakers'

import { RemoveSalePackagingDialog } from '..'
import { useRemoveSalePackagingDialog } from '../use-remove-sale-packaging-dialog'

vi.mock('../use-remove-sale-packaging-dialog', () => ({
  useRemoveSalePackagingDialog: vi.fn(),
}))

const useRemoveSalePackagingDialogMock = vi.mocked(useRemoveSalePackagingDialog)
const PACK = SalePackagingFaker.fake({ id: 'pack', name: 'Pack com 6' })
const COMBOS = [
  { discountId: 'discount-1', name: 'Combo Churrasco', status: 'active' as const },
  { discountId: 'discount-2', name: 'Combo Família', status: 'active' as const },
]

function createState(
  overrides: Partial<ReturnType<typeof useRemoveSalePackagingDialog>> = {},
): ReturnType<typeof useRemoveSalePackagingDialog> {
  return {
    combos: [],
    formError: null,
    handleConfirm: vi.fn(),
    handleRetry: vi.fn(),
    hasImpactError: false,
    isLoadingImpact: false,
    isPending: false,
    ...overrides,
  }
}

function renderDialog() {
  const onOpenChange = vi.fn()
  render(
    <RemoveSalePackagingDialog
      isOpen
      onOpenChange={onOpenChange}
      onSuccess={vi.fn()}
      productId='product-1'
      productName='Água mineral 500 ml'
      salePackaging={PACK}
    />,
  )
  return { onOpenChange }
}

describe('RemoveSalePackagingDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useRemoveSalePackagingDialogMock.mockReturnValue(createState())
  })

  afterEach(cleanup)

  it('lists the Combos that require the packaging and will be deactivated', () => {
    const state = createState({ combos: COMBOS })
    useRemoveSalePackagingDialogMock.mockReturnValue(state)
    renderDialog()

    expect(screen.getByRole('dialog', { name: 'Remover Pack com 6?' })).toBeDefined()
    expect(screen.getByText('Esta ação não pode ser desfeita.')).toBeDefined()
    expect(
      screen.getByText('2 combos exigem esta embalagem e serão desativados:'),
    ).toBeDefined()
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Combo Churrasco',
      'Combo Família',
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Remover e desativar combos' }))
    expect(state.handleConfirm).toHaveBeenCalledOnce()
  })

  it('uses the singular for one Combo', () => {
    useRemoveSalePackagingDialogMock.mockReturnValue(
      createState({ combos: COMBOS.slice(0, 1) }),
    )
    renderDialog()

    expect(
      screen.getByText('1 combo exige esta embalagem e será desativado:'),
    ).toBeDefined()
  })

  it('states that no Combo requires the packaging', () => {
    renderDialog()

    expect(screen.getByText('Nenhum combo exige esta embalagem.')).toBeDefined()
    expect(screen.queryByRole('list')).toBeNull()
    expect(screen.getByRole('button', { name: 'Remover embalagem' })).toBeDefined()
  })

  it('blocks the removal while the Combos are being checked', () => {
    useRemoveSalePackagingDialogMock.mockReturnValue(
      createState({ combos: undefined, isLoadingImpact: true }),
    )
    renderDialog()

    expect(screen.getByRole('status').textContent).toContain('Verificando os combos')
    expect(
      (screen.getByRole('button', { name: 'Remover embalagem' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true)
  })

  it('offers a retry when the Combos cannot be checked', () => {
    const state = createState({ combos: undefined, hasImpactError: true })
    useRemoveSalePackagingDialogMock.mockReturnValue(state)
    const { onOpenChange } = renderDialog()

    expect(screen.getByRole('alert').textContent).toContain(
      'Não foi possível verificar os combos',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(state.handleRetry).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('shows a removal failure and the pending state', () => {
    useRemoveSalePackagingDialogMock.mockReturnValue(
      createState({ formError: 'Falha ao remover.', isPending: true }),
    )
    renderDialog()

    expect(screen.getByRole('alert').textContent).toBe('Falha ao remover.')
    expect(
      (screen.getByRole('button', { name: 'Removendo…' }) as HTMLButtonElement).disabled,
    ).toBe(true)
  })
})
