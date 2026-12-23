import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ProductSalePackagingFields, type ProductSalePackagingFieldsProps } from '..'

const onAddSalePackaging = vi.fn()
const onRemoveSalePackaging = vi.fn()
const onSalePackagingChange = vi.fn()

function renderFields(overrides: Partial<ProductSalePackagingFieldsProps> = {}) {
  return render(
    <ProductSalePackagingFields
      isAccompanimentSelected={false}
      onAddSalePackaging={onAddSalePackaging}
      onRemoveSalePackaging={onRemoveSalePackaging}
      onSalePackagingChange={onSalePackagingChange}
      salePackagingErrors={[{}, {}]}
      salePackagings={[
        {
          id: 'sale-packaging-0',
          name: 'Unidade',
          quantity: '1',
          price: '',
          isSuggested: true,
        },
        {
          id: 'sale-packaging-1',
          name: 'Pack com 6',
          quantity: '6',
          price: '20,00',
          isSuggested: false,
        },
      ]}
      unit='un'
      {...overrides}
    />,
  )
}

function field(name: string) {
  return screen.getByRole('textbox', { name }) as HTMLInputElement
}

describe('ProductSalePackagingFields', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(cleanup)

  it('renders the heading and one row of named fields per sale packaging', () => {
    renderFields()

    expect(
      screen.getByRole('heading', { name: 'Embalagens de venda e preços' }),
    ).toBeDefined()
    expect(screen.getAllByRole('group')).toHaveLength(2)
    expect(field('Nome da embalagem 1').value).toBe('Unidade')
    expect(field('Quantidade da embalagem 1').value).toBe('1')
    expect(field('Preço da embalagem 1').value).toBe('')
    expect(field('Preço da embalagem 1').placeholder).toBe('0,00')
    expect(field('Nome da embalagem 2').value).toBe('Pack com 6')
    expect(screen.getAllByText('un')).toHaveLength(2)
    expect(screen.getByText(/o produto fica indisponível no PDV\./)).toBeDefined()
  })

  it('explains that only the resale is unavailable for an Accompaniment', () => {
    renderFields({ isAccompanimentSelected: true })

    expect(
      screen.getByText(/o produto não é vendido como revenda no PDV\./),
    ).toBeDefined()
    expect(screen.queryByText(/o produto fica indisponível no PDV\./)).toBeNull()
  })

  it('delegates field changes, additions and removals', () => {
    renderFields()

    fireEvent.change(field('Nome da embalagem 1'), { target: { value: 'Lata' } })
    fireEvent.change(field('Quantidade da embalagem 2'), { target: { value: '12' } })
    fireEvent.change(field('Preço da embalagem 2'), { target: { value: '39,90' } })
    fireEvent.click(screen.getByRole('button', { name: 'Remover embalagem 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar embalagem' }))

    expect(onSalePackagingChange.mock.calls).toEqual([
      ['sale-packaging-0', { name: 'Lata' }],
      ['sale-packaging-1', { quantity: '12' }],
      ['sale-packaging-1', { price: '39,90' }],
    ])
    expect(onRemoveSalePackaging).toHaveBeenCalledExactlyOnceWith('sale-packaging-1')
    expect(onAddSalePackaging).toHaveBeenCalledOnce()
  })

  it('links each error message to its own field', () => {
    renderFields({
      salePackagingErrors: [
        {},
        {
          name: 'Já existe uma embalagem com este nome neste produto.',
          quantity: 'Quantidade inválida',
          price: 'Preço inválido',
        },
      ],
    })

    for (const [fieldName, message] of [
      ['Nome da embalagem 2', 'Já existe uma embalagem com este nome neste produto.'],
      ['Quantidade da embalagem 2', 'Quantidade inválida'],
      ['Preço da embalagem 2', 'Preço inválido'],
    ] as const) {
      const input = field(fieldName)
      expect(input.getAttribute('aria-invalid')).toBe('true')
      expect(input.getAttribute('aria-describedby')).toBe(screen.getByText(message).id)
    }
    expect(field('Nome da embalagem 1').getAttribute('aria-invalid')).toBe('false')
    expect(field('Nome da embalagem 1').getAttribute('aria-describedby')).toBeNull()
  })

  it('keeps the add action when every row was removed', () => {
    renderFields({ salePackagingErrors: [], salePackagings: [] })

    expect(screen.queryByRole('group')).toBeNull()
    expect(screen.getByRole('button', { name: 'Adicionar embalagem' })).toBeDefined()
  })

  it('shows a lone Unidade as a single price with a link to add packagings', () => {
    renderFields({
      salePackagingErrors: [{}],
      salePackagings: [
        {
          id: 'sale-packaging-0',
          name: 'Unidade',
          quantity: '1',
          price: '',
          isSuggested: true,
        },
      ],
    })

    expect(screen.queryByRole('textbox', { name: /Nome da embalagem/ })).toBeNull()
    fireEvent.change(screen.getByRole('textbox', { name: 'Preço de revenda' }), {
      target: { value: '4,00' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Vender também em pacotes ou caixas' }),
    )

    expect(onSalePackagingChange).toHaveBeenCalledWith('sale-packaging-0', {
      price: '4,00',
    })
    expect(onAddSalePackaging).toHaveBeenCalledOnce()
  })

  it('keeps the rows while a typed name and quantity pass through one unit', () => {
    const row = {
      id: 'sale-packaging-1',
      name: 'Unidade',
      quantity: '',
      price: '',
      isSuggested: false,
    }
    const props: ProductSalePackagingFieldsProps = {
      isAccompanimentSelected: false,
      onAddSalePackaging,
      onRemoveSalePackaging,
      onSalePackagingChange,
      salePackagingErrors: [{}],
      salePackagings: [row],
      unit: 'un',
    }
    const { rerender } = render(<ProductSalePackagingFields {...props} />)

    rerender(
      <ProductSalePackagingFields
        {...props}
        salePackagings={[{ ...row, quantity: '1' }]}
      />,
    )

    expect(field('Quantidade da embalagem 1').value).toBe('1')
  })

  it('returns to the single price when only the unit row is left', () => {
    const { rerender } = renderFields()
    const unit = {
      id: 'sale-packaging-0',
      name: 'Unidade',
      quantity: '1',
      price: '',
      isSuggested: true,
    }

    fireEvent.click(screen.getByRole('button', { name: /Remover.*2|Remover Pack/ }))
    rerender(
      <ProductSalePackagingFields
        isAccompanimentSelected={false}
        onAddSalePackaging={onAddSalePackaging}
        onRemoveSalePackaging={onRemoveSalePackaging}
        onSalePackagingChange={onSalePackagingChange}
        salePackagingErrors={[{}]}
        salePackagings={[unit]}
        unit='un'
      />,
    )

    expect(onRemoveSalePackaging).toHaveBeenCalledWith('sale-packaging-1')
    expect(screen.getByRole('textbox', { name: 'Preço de revenda' })).toBeDefined()
  })
})
