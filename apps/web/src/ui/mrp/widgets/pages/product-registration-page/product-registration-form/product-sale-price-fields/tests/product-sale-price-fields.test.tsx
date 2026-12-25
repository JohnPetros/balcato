import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ProductSalePriceFields, type ProductSalePriceFieldsProps } from '..'

const HINT = 'Opcional. Sem preço, o produto fica indisponível no PDV.'
const ACCOMPANIMENT_LABEL = 'Preço como acompanhamento'

const registerMock = vi.fn((name: string) => ({ name })) as never

function renderFields(overrides: Partial<ProductSalePriceFieldsProps> = {}) {
  return render(
    <ProductSalePriceFields
      accompanimentPrice=''
      fieldErrors={{}}
      isAccompanimentPriceVisible={false}
      onAccompanimentPriceChange={vi.fn()}
      register={registerMock}
      {...overrides}
    />,
  )
}

function accompanimentField() {
  return screen.getByRole('textbox', { name: ACCOMPANIMENT_LABEL }) as HTMLInputElement
}

describe('ProductSalePriceFields', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(cleanup)

  it('renders nothing when the price field is not visible', () => {
    const { container } = renderFields()

    expect(container.firstChild).toBeNull()
    expect(registerMock).not.toHaveBeenCalled()
  })

  it.each([
    ['without a typed value', ''],
    ['with a typed value', '12,50'],
    ['with a zero price', '0'],
  ])('shows only the Accompaniment price %s', (_name, accompanimentPrice) => {
    renderFields({ accompanimentPrice, isAccompanimentPriceVisible: true })

    expect(
      screen.getAllByRole('textbox').map((input) => input.getAttribute('id')),
    ).toEqual(['accompaniment-price-input'])
    expect(accompanimentField().value).toBe(accompanimentPrice)
    expect(screen.getAllByText(HINT)).toHaveLength(1)
    expect(screen.queryByRole('textbox', { name: 'Preço de revenda' })).toBeNull()
  })

  it('presents an optional affixed decimal field with the R$ prefix, placeholder and hint', () => {
    renderFields({ isAccompanimentPriceVisible: true })

    const input = accompanimentField()
    expect(screen.getByText('R$')).toBeDefined()
    expect(input.type).toBe('text')
    expect(input.getAttribute('inputmode')).toBe('decimal')
    expect(input.placeholder).toBe('0,00')
    expect(input.getAttribute('data-focus-ring')).toBe('delegated')
    expect(input.getAttribute('aria-invalid')).toBe('false')
    expect(input.getAttribute('aria-describedby')).toBe('accompaniment-price-hint')
    expect(screen.getByText(HINT).id).toBe('accompaniment-price-hint')
    expect(registerMock).toHaveBeenCalledWith('accompanimentPrice')
  })

  it('shows the typed value, including a decimal comma', () => {
    renderFields({ accompanimentPrice: '9,75', isAccompanimentPriceVisible: true })

    expect(accompanimentField().value).toBe('9,75')
    expect(screen.getByDisplayValue('9,75').getAttribute('name')).toBe(
      'accompanimentPrice',
    )
    expect(registerMock).toHaveBeenCalledWith('accompanimentPrice')
  })

  it('delegates each change to the handler', () => {
    const onAccompanimentPriceChange = vi.fn()
    renderFields({ isAccompanimentPriceVisible: true, onAccompanimentPriceChange })

    fireEvent.change(accompanimentField(), { target: { value: '12,00' } })
    expect(onAccompanimentPriceChange).toHaveBeenCalledExactlyOnceWith('12,00')
    expect(onAccompanimentPriceChange).toHaveBeenCalledOnce()

    fireEvent.change(accompanimentField(), { target: { value: '9' } })
    expect(onAccompanimentPriceChange).toHaveBeenLastCalledWith('9')
    expect(onAccompanimentPriceChange).toHaveBeenCalledTimes(2)
  })

  it('links the error to its field and marks it invalid', () => {
    renderFields({
      fieldErrors: { accompanimentPrice: 'Preço inválido.' },
      isAccompanimentPriceVisible: true,
    })

    const accompanimentPrice = accompanimentField()
    expect(accompanimentPrice.getAttribute('aria-invalid')).toBe('true')
    expect(accompanimentPrice.getAttribute('aria-describedby')).toBe(
      'accompaniment-price-hint accompaniment-price-error',
    )
    expect(screen.getByText('Preço inválido.').id).toBe('accompaniment-price-error')
    expect(screen.getByText(HINT).id).toBe('accompaniment-price-hint')
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
  })

  it('does not show an error for a hidden field', () => {
    renderFields({ fieldErrors: { accompanimentPrice: 'Preço inválido.' } })

    expect(screen.queryByText('Preço inválido.')).toBeNull()
  })
})
