import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { BrandFaker, SalePackagingFaker } from '@balcato/core/mrp/domain/entities/fakers'

import { SalePackagingDialog, type SalePackagingDialogProps } from '..'
import { useSalePackagingDialog } from '../use-sale-packaging-dialog'

vi.mock('../use-sale-packaging-dialog', () => ({ useSalePackagingDialog: vi.fn() }))

const useSalePackagingDialogMock = vi.mocked(useSalePackagingDialog)
const PACK = SalePackagingFaker.fake({ name: 'Pack com 6', quantity: 6, price: 21 })

function createState(
  overrides: Partial<ReturnType<typeof useSalePackagingDialog>> = {},
): ReturnType<typeof useSalePackagingDialog> {
  return {
    errors: {},
    formError: null,
    handleActiveChange: vi.fn(),
    handleSubmit: vi.fn(async (event) => event?.preventDefault()),
    isActive: true,
    isEdit: false,
    isPending: false,
    register: vi.fn((name: string) => ({ name })) as never,
    stockPreview: null,
    ...overrides,
  }
}

function renderDialog(overrides: Partial<SalePackagingDialogProps> = {}) {
  const props = {
    isOpen: true,
    onOpenChange: vi.fn(),
    onSuccess: vi.fn(),
    productId: 'product-1',
    productName: 'Água mineral 500 ml',
    unit: 'un',
    ...overrides,
  }
  render(<SalePackagingDialog {...props} />)
  return props
}

describe('SalePackagingDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useSalePackagingDialogMock.mockReturnValue(createState())
  })

  afterEach(cleanup)

  it('asks for the name, quantity and price of a new sale packaging', () => {
    renderDialog()

    expect(
      screen.getByRole('dialog', { name: 'Adicionar embalagem de venda' }),
    ).toBeDefined()
    expect(
      screen.getByText('Uma forma de vender Água mineral 500 ml no PDV.'),
    ).toBeDefined()
    expect(screen.getByRole('textbox', { name: 'Nome' })).toBeDefined()
    expect(screen.getByRole('textbox', { name: 'Quantidade' })).toBeDefined()
    expect(screen.getByRole('textbox', { name: 'Preço de venda' })).toBeDefined()
    expect(screen.getByText('un')).toBeDefined()
    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.queryByText(/do estoque/)).toBeNull()
  })

  it('names the brand of a By-brand product in the title', () => {
    renderDialog({ brand: BrandFaker.fake({ name: 'Kibon' }) })

    expect(
      screen.getByRole('dialog', {
        name: 'Adicionar embalagem de venda da marca Kibon',
      }),
    ).toBeDefined()
  })

  it('shows the status switch and the stock effect when editing', () => {
    const state = createState({
      isEdit: true,
      stockPreview: 'Cada Pack com 6 vendido baixa 6 un do estoque.',
    })
    useSalePackagingDialogMock.mockReturnValue(state)
    renderDialog({ salePackaging: PACK })

    expect(
      screen.getByRole('dialog', { name: 'Editar embalagem de venda' }),
    ).toBeDefined()
    expect(screen.getByText('Pack com 6 de Água mineral 500 ml.')).toBeDefined()
    expect(
      screen.getByText(
        'Cada Pack com 6 vendido baixa 6 un do estoque. As vendas já registradas não mudam.',
      ),
    ).toBeDefined()
    fireEvent.click(screen.getByRole('switch', { name: 'Embalagem Pack com 6 ativa' }))
    expect(state.handleActiveChange).toHaveBeenCalledWith(false, expect.anything())
    expect(screen.getByRole('button', { name: 'Salvar alterações' })).toBeDefined()
  })

  it('links each field error to its field and keeps the server error visible', () => {
    useSalePackagingDialogMock.mockReturnValue(
      createState({
        errors: {
          name: { type: 'custom', message: 'Informe o nome da embalagem.' },
          quantity: { type: 'custom', message: 'Quantidade inválida' },
          price: { type: 'custom', message: 'Preço inválido' },
        },
        formError: 'Não foi possível salvar.',
      }),
    )
    renderDialog()

    for (const [label, message] of [
      ['Nome', 'Informe o nome da embalagem.'],
      ['Quantidade', 'Quantidade inválida'],
      ['Preço de venda', 'Preço inválido'],
    ] as const) {
      const input = screen.getByRole('textbox', { name: label })
      expect(input.getAttribute('aria-invalid')).toBe('true')
      expect(input.getAttribute('aria-describedby')).toBe(screen.getByText(message).id)
    }
    expect(screen.getByText('Não foi possível salvar.')).toBeDefined()
  })

  it('submits, cancels and blocks both actions while saving', () => {
    const state = createState()
    useSalePackagingDialogMock.mockReturnValue(state)
    const props = renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar embalagem' }))
    expect(state.handleSubmit).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(props.onOpenChange).toHaveBeenCalledWith(false)

    cleanup()
    useSalePackagingDialogMock.mockReturnValue(createState({ isPending: true }))
    renderDialog()
    expect(
      (screen.getByRole('button', { name: 'Salvando…' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(
      (screen.getByRole('button', { name: 'Cancelar' }) as HTMLButtonElement).disabled,
    ).toBe(true)
  })
})
