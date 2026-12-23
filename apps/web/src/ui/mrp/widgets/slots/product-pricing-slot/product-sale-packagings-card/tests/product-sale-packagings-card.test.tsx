import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BrandFaker,
  ProductFaker,
  SalePackagingFaker,
} from '@balcato/core/mrp/domain/entities/fakers'
import type { ProductPricingDetails } from '@balcato/core/mrp/domain/structures'

import { ProductSalePackagingsCard, type ProductSalePackagingsCardProps } from '..'
import { useSinglePriceRow } from '../single-price-row/use-single-price-row'
import { useProductSalePackagingsCard } from '../use-product-sale-packagings-card'

vi.mock('../use-product-sale-packagings-card', () => ({
  useProductSalePackagingsCard: vi.fn(),
}))

vi.mock('../single-price-row/use-single-price-row', () => ({
  useSinglePriceRow: vi.fn(),
}))

const useSinglePriceRowMock = vi.mocked(useSinglePriceRow)
const useProductSalePackagingsCardMock = vi.mocked(useProductSalePackagingsCard)
const handleStatusChange = vi.fn()
let pendingStatuses: Record<string, boolean> = {}

// Mirrors what the card hook derives; its own test covers the rules.
function mockCardHook() {
  useProductSalePackagingsCardMock.mockImplementation(
    ({ canManage, details, onAdd, onEdit }) => {
      const lists = details.salePackagingLists
      const isByBrand = details.mode === 'resale-by-brand'
      const singleList = isByBrand ? [] : (lists[0]?.salePackagings ?? [])
      const isSinglePrice =
        canManage &&
        lists.length > 0 &&
        lists.every(({ salePackagings }) =>
          salePackagings.every((item) => item.id === 'unit'),
        )
      const add = (target: HTMLElement) => onAdd(undefined, target)
      return {
        isByBrand,
        isSinglePrice,
        lists,
        singleList,
        pendingStatuses,
        handleAddSingle: canManage ? add : undefined,
        handleAddPackaging: add,
        handleHeaderAdd:
          canManage && singleList.length > 0 && !isSinglePrice ? add : undefined,
        handleEditSingle: (salePackaging, target) =>
          onEdit(salePackaging, undefined, target),
        handleStatusChange,
      }
    },
  )
}

const UNIT = SalePackagingFaker.fake({ id: 'unit', name: 'Unidade', price: 4 })
const PACK = SalePackagingFaker.fake({
  id: 'pack',
  name: 'Pack com 6',
  quantity: 6,
  price: 21,
})
const BALE = SalePackagingFaker.fake({
  id: 'bale',
  name: 'Fardo com 12',
  quantity: 12,
  price: 39,
  isActive: false,
})
const KIBON = BrandFaker.fake({ id: 'kibon', name: 'Kibon' })
const NESTLE = BrandFaker.fake({ id: 'nestle', name: 'Nestlé', isPrimary: false })

function createDetails(
  overrides: Partial<ProductPricingDetails> = {},
): ProductPricingDetails {
  return {
    mode: 'resale-single',
    product: ProductFaker.fake({ categories: ['resale'], unit: 'un' }),
    salePackagingLists: [{ isPrimaryBrand: false, salePackagings: [UNIT, PACK, BALE] }],
    sizes: [],
    accompanimentPrice: null,
    suggestedAccompanimentPrice: null,
    ...overrides,
  }
}

const BY_BRAND_DETAILS = createDetails({
  mode: 'resale-by-brand',
  salePackagingLists: [
    { brand: KIBON, isPrimaryBrand: true, salePackagings: [UNIT, BALE] },
    { brand: NESTLE, isPrimaryBrand: false, salePackagings: [] },
  ],
})

function renderCard(overrides: Partial<ProductSalePackagingsCardProps> = {}) {
  const props = {
    canManage: true,
    details: createDetails(),
    onAdd: vi.fn(),
    onEdit: vi.fn(),
    onRemove: vi.fn(),
    productId: 'product-1',
    ...overrides,
  }
  render(<ProductSalePackagingsCard {...props} />)
  return props
}

function row(name: string) {
  return screen.getByRole('row', { name: new RegExp(name) })
}

describe('ProductSalePackagingsCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    pendingStatuses = {}
    mockCardHook()
    useSinglePriceRowMock.mockReturnValue({
      error: undefined,
      isSaving: false,
      value: '4,00',
      handleBlur: vi.fn(),
      handleChange: vi.fn(),
      handleKeyDown: vi.fn(),
    })
  })

  afterEach(cleanup)

  it('lists each sale packaging with its quantity, price, status and actions', () => {
    renderCard()

    expect(screen.getByRole('heading', { name: 'Embalagens de venda (3)' })).toBeDefined()
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['Nome', 'Quantidade', 'Preço', 'Status', 'Ações'])
    const pack = within(row('Pack com 6'))
    expect(pack.getByText('6 un')).toBeDefined()
    expect(pack.getByText('R$ 21,00')).toBeDefined()
    expect(
      pack
        .getByRole('switch', { name: 'Embalagem Pack com 6 ativa' })
        .getAttribute('aria-checked'),
    ).toBe('true')
    expect(within(row('Fardo com 12')).getByText('Inativa · fora do PDV')).toBeDefined()
    expect(screen.getByText(/Só as embalagens ativas aparecem no PDV\./)).toBeDefined()
    expect(document.getElementById('sale-packagings')).not.toBeNull()
    expect(useProductSalePackagingsCardMock).toHaveBeenCalledWith(
      expect.objectContaining({ canManage: true, productId: 'product-1' }),
    )
  })

  it('delegates adding, editing, removing and switching a sale packaging', () => {
    const props = renderCard()

    const add = screen.getByRole('button', { name: 'Adicionar embalagem' })
    fireEvent.click(add)
    const edit = screen.getByRole('button', { name: 'Editar Pack com 6' })
    fireEvent.click(edit)
    const remove = screen.getByRole('button', { name: 'Remover Pack com 6' })
    fireEvent.click(remove)
    fireEvent.click(screen.getByRole('switch', { name: 'Embalagem Pack com 6 ativa' }))

    expect(props.onAdd).toHaveBeenCalledWith(undefined, add)
    expect(props.onEdit).toHaveBeenCalledWith(PACK, undefined, edit)
    expect(props.onRemove).toHaveBeenCalledWith(PACK, remove)
    expect(handleStatusChange).toHaveBeenCalledExactlyOnceWith('pack', false)
  })

  it('shows the requested status and locks the switch while it is being saved', () => {
    pendingStatuses = { pack: false }
    renderCard()

    const pack = screen.getByRole('switch', { name: 'Embalagem Pack com 6 ativa' })
    expect(pack.getAttribute('aria-checked')).toBe('false')
    expect(pack.getAttribute('data-disabled')).toBe('')
    expect(within(row('Pack com 6')).getByText('Inativa · fora do PDV')).toBeDefined()
    fireEvent.click(pack)
    expect(handleStatusChange).not.toHaveBeenCalled()
  })

  it('shows Operators the same data as status badges without actions', () => {
    renderCard({ canManage: false })

    expect(
      screen.getByText(
        'Formas de vender este produto no PDV. Só gerentes podem alterar as embalagens.',
      ),
    ).toBeDefined()
    expect(screen.queryByRole('columnheader', { name: 'Ações' })).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getAllByText('Ativa')).toHaveLength(2)
    expect(screen.getByText('Inativa · fora do PDV')).toBeDefined()
    expect(screen.queryByText(/Só as embalagens ativas/)).toBeNull()
  })

  it('offers the first packaging to a Manager when a Single-stock product has none', () => {
    const props = renderCard({
      details: createDetails({
        salePackagingLists: [{ isPrimaryBrand: false, salePackagings: [] }],
      }),
    })

    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Preço de revenda' })).toBeDefined()
    expect(screen.getByRole('textbox', { name: 'Preço de revenda' })).toBeDefined()
    const add = screen.getByRole('button', {
      name: 'Vender também em pacotes ou caixas',
    })
    fireEvent.click(add)
    expect(props.onAdd).toHaveBeenCalledWith(undefined, add)
  })

  it('shows a lone active Unidade as a single price to a Manager', () => {
    renderCard({
      details: createDetails({
        salePackagingLists: [{ isPrimaryBrand: false, salePackagings: [UNIT] }],
      }),
    })

    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Adicionar embalagem' })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Preço de revenda' })).toBeDefined()
    expect(useSinglePriceRowMock).toHaveBeenCalledWith(
      expect.objectContaining({ salePackaging: UNIT }),
    )
  })

  it('switches a single price off and on again without leaving the view', () => {
    renderCard({
      details: createDetails({
        salePackagingLists: [{ isPrimaryBrand: false, salePackagings: [UNIT] }],
      }),
    })

    fireEvent.click(
      screen.getByRole('switch', { name: 'Preço de revenda: venda no PDV ativa' }),
    )

    expect(handleStatusChange).toHaveBeenCalledExactlyOnceWith('unit', false)
  })

  it('shows an inactive single price as out of PDV', () => {
    pendingStatuses = { unit: false }
    renderCard({
      details: createDetails({
        salePackagingLists: [{ isPrimaryBrand: false, salePackagings: [UNIT] }],
      }),
    })

    expect(screen.queryByRole('table')).toBeNull()
    expect(screen.getByText('Inativa · fora do PDV')).toBeDefined()
  })

  it('shows one block per brand with its main brand, summary and empty state', () => {
    const props = renderCard({ details: BY_BRAND_DETAILS })

    expect(
      screen.getByRole('heading', { name: 'Embalagens de venda (2 marcas)' }),
    ).toBeDefined()
    const kibon = within(screen.getByRole('region', { name: 'Kibon' }))
    expect(kibon.getByText('Marca principal')).toBeDefined()
    expect(kibon.getByText('2 embalagens · 1 inativa')).toBeDefined()
    expect(
      kibon.getByRole('table', { name: 'Embalagens de venda de Kibon' }),
    ).toBeDefined()
    const nestle = within(screen.getByRole('region', { name: 'Nestlé' }))
    expect(nestle.queryByText('Marca principal')).toBeNull()
    expect(nestle.getByText('Fora do PDV')).toBeDefined()
    expect(
      nestle.getByRole('textbox', { name: 'Preço de revenda de Nestlé' }),
    ).toBeDefined()
    expect(screen.getByText(/independente da embalagem de compra/)).toBeDefined()

    const addToKibon = kibon.getByRole('button', { name: 'Adicionar embalagem' })
    fireEvent.click(addToKibon)
    const addToNestle = nestle.getByRole('button', {
      name: 'Vender também em pacotes ou caixas',
    })
    fireEvent.click(addToNestle)
    const edit = kibon.getByRole('button', { name: 'Editar Unidade' })
    fireEvent.click(edit)

    expect(props.onAdd).toHaveBeenNthCalledWith(1, KIBON, addToKibon)
    expect(props.onAdd).toHaveBeenNthCalledWith(2, NESTLE, addToNestle)
    expect(props.onEdit).toHaveBeenCalledWith(UNIT, KIBON, edit)
  })

  it('keeps the By-brand layout without actions for Operators', () => {
    renderCard({ canManage: false, details: BY_BRAND_DETAILS })

    expect(screen.getByRole('region', { name: 'Kibon' })).toBeDefined()
    expect(screen.getByRole('region', { name: 'Nestlé' })).toBeDefined()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
  })

  it('asks for a brand first when a By-brand product has none', () => {
    renderCard({
      details: createDetails({ mode: 'resale-by-brand', salePackagingLists: [] }),
    })

    expect(
      screen.getByRole('heading', { name: 'Nenhuma marca cadastrada' }),
    ).toBeDefined()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
