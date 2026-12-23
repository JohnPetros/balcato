import type {
  SalesCatalogBrand,
  SalesCatalogSalePackaging,
} from '@balcato/core/pdv/domain/structures'
import { SalesCatalogProductFaker } from '@balcato/core/pdv/domain/structures/fakers'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ResaleConfigurationDialog } from '..'

function salePackaging(
  salePackagingId: string,
  name: string,
  quantity: number,
  basePrice: number,
  isAvailable = true,
): SalesCatalogSalePackaging {
  return {
    salePackagingId,
    name,
    quantity,
    basePrice,
    isActive: true,
    isAvailable,
  }
}

function brand(
  brandId: string,
  name: string,
  salePackagings: SalesCatalogSalePackaging[],
  overrides: Partial<SalesCatalogBrand> = {},
): SalesCatalogBrand {
  return {
    brandId,
    name,
    isActive: true,
    isAvailable: true,
    salePackagings,
    ...overrides,
  }
}

const product = SalesCatalogProductFaker.fake({
  productId: 'product-resale',
  name: 'Pote pronto',
  stockControl: 'by-brand',
  salePackagings: [],
  resaleBrands: [
    brand('brand-1', 'Marca Frooty', [salePackaging('unit', 'Unidade', 1, 15)]),
  ],
})

const byBrandProduct = SalesCatalogProductFaker.fake({
  productId: 'product-popsicle',
  name: 'Picolé de morango',
  unit: 'un',
  stockControl: 'by-brand',
  salePackagings: [],
  resaleBrands: [
    brand(
      'kibon',
      'Kibon',
      [
        salePackaging('kibon-unit', 'Unidade', 1, 6),
        salePackaging('kibon-box', 'Caixa com 12', 12, 60),
      ],
      { availableQuantity: 24 },
    ),
    brand('froneri', 'Froneri', [salePackaging('froneri-unit', 'Unidade', 1, 5, false)], {
      isAvailable: false,
      availableQuantity: 0,
    }),
  ],
})

const singleProduct = SalesCatalogProductFaker.fake({
  productId: 'product-water',
  name: 'Água mineral',
  unit: 'un',
  availableQuantity: 5,
  salePackagings: [
    salePackaging('unit', 'Unidade', 1, 4),
    salePackaging('pack', 'Pack 6', 6, 21, false),
  ],
})

function renderDialog(
  props: Partial<Parameters<typeof ResaleConfigurationDialog>[0]> = {},
) {
  const onSave = vi.fn()
  render(
    <ResaleConfigurationDialog
      isOpen
      onOpenChange={vi.fn()}
      onSave={onSave}
      product={byBrandProduct}
      {...props}
    />,
  )

  return { onSave }
}

function radio(name: string) {
  return screen.getByRole('radio', { name })
}

function addButton() {
  return screen.getByRole<HTMLButtonElement>('button', {
    name: /Adicionar ao carrinho/,
  })
}

function textOf(element: HTMLElement) {
  return element.textContent?.replace(/\s/g, ' ')
}

describe('ResaleConfigurationDialog', () => {
  afterEach(cleanup)

  it('requires a brand and emits the resale line', () => {
    const { onSave } = renderDialog({ product })

    const brandOption = radio('Marca Frooty')
    brandOption.focus()
    expect(document.activeElement).toBe(brandOption)
    fireEvent.click(brandOption)
    expect(screen.getByRole('region', { name: 'Preço' }).textContent).toContain('Preço')
    addButton().focus()
    expect(document.activeElement).toBe(addButton())
    fireEvent.click(addButton())

    expect(onSave).toHaveBeenCalledWith({
      accompanimentIds: [],
      brandId: 'brand-1',
      kind: 'resale',
      productId: 'product-resale',
      quantity: 1,
      salePackagingId: 'unit',
    })
  })

  it('opens a By-brand product with no brand selected and the reason on the blocked action', () => {
    renderDialog()

    const brands = screen.getByRole('radiogroup', { name: '1. Marca' })
    for (const option of within(brands).getAllByRole('radio')) {
      expect(option.getAttribute('aria-checked')).toBe('false')
    }
    expect(screen.getByText('2 marcas · Obrigatório')).toBeTruthy()
    expect(
      screen.getByText('Escolha uma marca para ver as embalagens dela.'),
    ).toBeTruthy()
    expect(screen.queryByRole('radiogroup', { name: '2. Embalagem' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Preço' })).toBeNull()
    expect(addButton().disabled).toBe(true)
    const reason = screen.getByText('Falta escolher a marca e a embalagem.')
    expect(addButton().getAttribute('aria-describedby')).toBe(reason.id)
  })

  it('disables a brand without stock and says why', () => {
    renderDialog()

    const froneri = radio('Froneri')
    fireEvent.click(froneri)

    expect(froneri.getAttribute('aria-disabled')).toBe('true')
    expect(froneri.getAttribute('aria-checked')).toBe('false')
    expect(
      document.getElementById(froneri.getAttribute('aria-describedby') ?? '')
        ?.textContent,
    ).toContain('Sem estoque')
  })

  it('lists the chosen brand packagings and updates price and write-off', () => {
    const { onSave } = renderDialog({
      salesChannel: {
        id: 'channel-1',
        name: 'Delivery próprio',
        percentage: 12,
      } as never,
    })

    fireEvent.click(radio('Kibon'))
    expect(screen.getByText('2 embalagens da Kibon · Obrigatório')).toBeTruthy()
    expect(screen.getByText('Falta escolher a embalagem.')).toBeTruthy()

    fireEvent.click(radio('Caixa com 12'))
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar quantidade' }))

    expect(screen.getByText('Baixa 12 un do estoque')).toBeTruthy()
    expect(screen.getByText('2 disponíveis')).toBeTruthy()
    expect(
      screen.getByText(
        '2 × Caixa com 12: a baixa será de 24 un no estoque da marca Kibon.',
      ),
    ).toBeTruthy()
    const price = textOf(screen.getByRole('region', { name: 'Preço' }))
    expect(price).toContain('Delivery próprio · +12%')
    expect(price).toContain('Base R$ 60,00')
    expect(price).toContain('R$ 67,20')
    expect(price).toContain('Subtotal · 2 × Caixa com 12R$ 134,40')
    expect(textOf(addButton())).toContain('R$ 134,40')
    fireEvent.click(addButton())
    expect(onSave).toHaveBeenCalledWith({
      accompanimentIds: [],
      brandId: 'kibon',
      kind: 'resale',
      productId: 'product-popsicle',
      quantity: 2,
      salePackagingId: 'kibon-box',
    })
  })

  it('selects the only packaging the balance can sell and keeps the others visible', () => {
    renderDialog({ product: singleProduct })

    expect(screen.queryByRole('radiogroup', { name: '1. Marca' })).toBeNull()
    expect(screen.getByRole('radiogroup', { name: '1. Embalagem' })).toBeTruthy()
    expect(radio('Unidade').getAttribute('aria-checked')).toBe('true')
    expect(radio('Pack 6').getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Estoque insuficiente: restam 5 un')).toBeTruthy()
    expect(
      screen.getByText('Unidade é a única embalagem disponível e já está selecionada.'),
    ).toBeTruthy()
    expect(screen.getByText('1 × Unidade: a baixa será de 1 un do estoque.')).toBeTruthy()
    expect(addButton().disabled).toBe(false)
  })

  it('chooses a brand and a packaging with the keyboard alone', async () => {
    renderDialog()

    radio('Kibon').focus()
    fireEvent.keyDown(radio('Kibon'), { key: ' ' })
    fireEvent.keyUp(radio('Kibon'), { key: ' ' })
    expect(radio('Kibon').getAttribute('aria-checked')).toBe('true')

    radio('Unidade').focus()
    fireEvent.keyDown(radio('Unidade'), { key: 'ArrowRight' })

    await waitFor(() => expect(document.activeElement).toBe(radio('Caixa com 12')))
    expect(radio('Caixa com 12').getAttribute('aria-checked')).toBe('true')
  })
})
