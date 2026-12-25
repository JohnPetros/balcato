import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { SalesCatalogListItem } from '@balcato/core/pdv/domain/structures'

import type { UnavailableSalesCatalogAvailability } from '@/ui/pdv/widgets/components/sales-catalog-availability-pill'

import { ComboProductDialog } from '..'
import { useComboProductDialog, type ComboProductRow } from '../use-combo-product-dialog'

import {
  missingPriceProduct,
  outOfStockProduct,
  portionProduct,
  resaleProduct,
} from '../../tests/combo-test-fixtures'

vi.mock('../use-combo-product-dialog', () => ({ useComboProductDialog: vi.fn() }))

function createAvailableRow(product: SalesCatalogListItem): ComboProductRow {
  return {
    availabilityPillId: `combo-product-availability-${product.productId}`,
    product,
  }
}

function createUnavailableRow(
  product: SalesCatalogListItem,
  unavailableReason: UnavailableSalesCatalogAvailability,
): ComboProductRow {
  return { ...createAvailableRow(product), unavailableReason }
}

function createView() {
  return {
    accompanimentIds: [],
    catalogError: null,
    configurationError: null,
    handleAdd: vi.fn(),
    handleDecreaseQuantity: vi.fn(),
    handleOpenChange: vi.fn(),
    handleIncreaseQuantity: vi.fn(),
    handleFilterChange: vi.fn(),
    handleSearchChange: vi.fn(),
    handleSelectBrand: vi.fn(),
    handleSelectPackaging: vi.fn(),
    handleSelectSize: vi.fn(),
    handleSelectProduct: vi.fn(),
    isCatalogError: false,
    isLoadingCatalog: false,
    isRefreshingCatalog: false,
    isValidConfiguration: false,
    kind: undefined,
    productRows: [createAvailableRow(portionProduct), createAvailableRow(resaleProduct)],
    quantity: 1,
    search: '',
    brandId: undefined,
    brandOptions: [],
    packagingOptions: [],
    resaleRowDescription: undefined,
    salePackagingId: undefined,
    unitPrice: 0,
    selectedProduct: undefined,
    selectedSize: undefined,
    subtotal: 0,
    toggleAccompaniment: vi.fn(),
  }
}

describe('ComboProductDialog', () => {
  afterEach(cleanup)
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useComboProductDialog).mockReturnValue(createView())
  })

  it('renders the selected filter as primary and inactive filters as outline', () => {
    render(
      <ComboProductDialog
        existingProductIds={[]}
        onAdd={vi.fn()}
        onOpenChange={vi.fn()}
        open
      />,
    )

    const todosButton = screen.getByRole('button', { name: 'Todos' })
    const portionsButton = screen.getByRole('button', { name: 'Porções' })
    const resaleButton = screen.getByRole('button', { name: 'Revendas' })

    expect(todosButton.getAttribute('aria-pressed')).toBe('true')
    expect(todosButton.className).toContain('bg-primary')
    expect(portionsButton.getAttribute('aria-pressed')).toBe('false')
    expect(portionsButton.className).toContain('border-border')
    expect(resaleButton.getAttribute('aria-pressed')).toBe('false')
    expect(resaleButton.className).toContain('border-border')
  })

  it('browses both Portion and Resale catalog states and delegates selection', () => {
    render(
      <ComboProductDialog
        existingProductIds={[]}
        onAdd={vi.fn()}
        onOpenChange={vi.fn()}
        open
      />,
    )
    expect(screen.getByRole('button', { name: /Açaí/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Brownie/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Porções' }))
    expect(
      vi.mocked(useComboProductDialog).mock.results[0].value.handleFilterChange,
    ).toHaveBeenCalledWith('portion')
    fireEvent.click(screen.getByRole('button', { name: /Açaí/ }))
    expect(
      vi.mocked(useComboProductDialog).mock.results[0].value.handleSelectProduct,
    ).toHaveBeenCalledWith(portionProduct)
  })

  it('renders and adds a single-stock resale with its sale packaging', () => {
    const handleAdd = vi.fn()
    const view = {
      ...createView(),
      handleAdd,
      isValidConfiguration: true,
      packagingOptions: [
        { value: 'packaging-unit', name: 'Unidade', detail: '1 un · R$ 10,00' },
      ],
      quantity: 3,
      resaleRowDescription: 'Revenda · Unidade',
      salePackagingId: 'packaging-unit',
      selectedProduct: resaleProduct,
      subtotal: 30,
      unitPrice: 10,
    }
    vi.mocked(useComboProductDialog).mockReturnValue(view)

    render(
      <ComboProductDialog
        existingProductIds={[]}
        onAdd={vi.fn()}
        onOpenChange={vi.fn()}
        open
      />,
    )

    const packaging = screen.getByRole('radio', { name: 'Unidade' })
    expect(packaging.getAttribute('aria-checked')).toBe('true')
    expect(
      document.getElementById(packaging.getAttribute('aria-describedby') ?? '')
        ?.textContent,
    ).toBe('1 un · R$ 10,00')
    expect(screen.getByRole('radiogroup', { name: 'Embalagem' }).textContent).toContain(
      'Unidade',
    )
    expect(screen.getByText('O combo exige exatamente esta embalagem.')).toBeTruthy()
    expect(screen.queryByRole('radiogroup', { name: 'Marca' })).toBeNull()
    expect(screen.getByRole('button', { name: /Brownie/ }).textContent).toContain(
      'Revenda · Unidade',
    )
    expect(screen.getByText('R$ 10,00')).toBeTruthy()
    expect(screen.getByText('R$ 30,00')).toBeTruthy()
    const addButton = screen.getByRole('button', { name: 'Adicionar ao combo' })
    expect(addButton).toHaveProperty('disabled', false)
    fireEvent.click(addButton)
    expect(handleAdd).toHaveBeenCalledOnce()
  })

  it('renders brands and packagings as single-choice radios and delegates canonical ids', () => {
    const view = {
      ...createView(),
      brandId: 'brand-crystal',
      brandOptions: [
        { value: 'brand-crystal', name: 'Crystal', detail: '2 embalagens' },
        { value: 'brand-bonafont', name: 'Bonafont', detail: '1 embalagem' },
      ],
      packagingOptions: [
        { value: 'packaging-unit', name: 'Unidade', detail: '1 un · R$ 6,00' },
        { value: 'packaging-pack', name: 'Pack com 6', detail: '6 un · R$ 30,00' },
      ],
      selectedProduct: resaleProduct,
    }
    vi.mocked(useComboProductDialog).mockReturnValue(view)

    render(
      <ComboProductDialog
        existingProductIds={[]}
        onAdd={vi.fn()}
        onOpenChange={vi.fn()}
        open
      />,
    )

    const crystal = screen.getByRole('radio', { name: 'Crystal' })
    const bonafont = screen.getByRole('radio', { name: 'Bonafont' })
    const pack = screen.getByRole('radio', { name: 'Pack com 6' })

    expect(crystal.getAttribute('aria-checked')).toBe('true')
    expect(bonafont.getAttribute('aria-checked')).toBe('false')
    expect(pack.getAttribute('aria-checked')).toBe('false')

    fireEvent.click(bonafont)
    expect(view.handleSelectBrand).toHaveBeenCalledWith('brand-bonafont')
    fireEvent.click(pack)
    expect(view.handleSelectPackaging).toHaveBeenCalledWith('packaging-pack')
    expect(screen.getByRole('button', { name: 'Adicionar ao combo' })).toHaveProperty(
      'disabled',
      true,
    )
  })

  it('delegates accompaniment toggling to the owning hook', () => {
    const selectedProduct = {
      ...portionProduct,
      sizes: [
        {
          ...portionProduct.sizes[0],
          accompaniments: [
            {
              accompanimentId: 'accompaniment-1',
              basePrice: 2,
              isActive: true,
              isAvailable: true,
              name: 'Granola',
              quantityPerPortion: 1,
              type: 'Complemento',
            },
          ],
        },
      ],
    }
    const view = {
      ...createView(),
      accompanimentIds: ['accompaniment-1'],
      selectedProduct,
      selectedSize: selectedProduct.sizes[0],
    }
    vi.mocked(useComboProductDialog).mockReturnValue(view)

    render(
      <ComboProductDialog
        existingProductIds={[]}
        onAdd={vi.fn()}
        onOpenChange={vi.fn()}
        open
      />,
    )
    const granolaCheckbox = screen.getByRole('checkbox', { name: /Granola/ })

    expect(granolaCheckbox.getAttribute('aria-checked')).toBe('true')
    fireEvent.click(granolaCheckbox)
    expect(view.toggleAccompaniment).toHaveBeenCalledTimes(1)
    expect(view.toggleAccompaniment).toHaveBeenCalledWith('accompaniment-1')
  })

  describe('unavailable rows', () => {
    function renderSearchedDialog() {
      const view = {
        ...createView(),
        productRows: [
          createAvailableRow(portionProduct),
          createUnavailableRow(outOfStockProduct, 'out_of_stock'),
          createUnavailableRow(missingPriceProduct, 'missing_price'),
        ],
        search: 'açaí',
        selectedProduct: portionProduct,
      }
      vi.mocked(useComboProductDialog).mockReturnValue(view)
      render(
        <ComboProductDialog
          existingProductIds={[]}
          onAdd={vi.fn()}
          onOpenChange={vi.fn()}
          open
        />,
      )

      return view
    }

    it('shows reason pills with text on disabled rows instead of the arrow icon', () => {
      renderSearchedDialog()

      const outOfStockRow = screen.getByRole('button', { name: /Pote de açaí 1 L/ })
      const missingPriceRow = screen.getByRole('button', { name: /Pote de açaí 500 ml/ })

      expect(outOfStockRow.textContent).toContain('Sem estoque')
      expect(missingPriceRow.textContent).toContain('Sem preço')
      expect(outOfStockRow.querySelector('svg.lucide-circle-off')).not.toBeNull()
      expect(
        missingPriceRow.querySelector('svg.lucide-circle-dollar-sign'),
      ).not.toBeNull()
      expect(outOfStockRow.querySelector('svg.lucide-arrow-right')).toBeNull()
      expect(
        screen
          .getByRole('button', { name: /Açaí\s*Porção/ })
          .querySelector('svg.lucide-arrow-right'),
      ).not.toBeNull()
    })

    it('exposes disabled rows with aria-disabled, a reason description and no selection state', () => {
      renderSearchedDialog()

      const outOfStockRow = screen.getByRole('button', { name: /Pote de açaí 1 L/ })
      const missingPriceRow = screen.getByRole('button', { name: /Pote de açaí 500 ml/ })
      const availableRow = screen.getByRole('button', { name: /Açaí\s*Porção/ })

      expect(outOfStockRow.getAttribute('aria-disabled')).toBe('true')
      expect(outOfStockRow.hasAttribute('disabled')).toBe(false)
      expect(outOfStockRow.hasAttribute('aria-pressed')).toBe(false)
      expect(missingPriceRow.getAttribute('aria-disabled')).toBe('true')
      expect(missingPriceRow.hasAttribute('aria-pressed')).toBe(false)
      expect(availableRow.hasAttribute('aria-disabled')).toBe(false)
      expect(availableRow.getAttribute('aria-pressed')).toBe('true')
      expect(
        document.getElementById(outOfStockRow.getAttribute('aria-describedby') ?? '')
          ?.textContent,
      ).toBe('Sem estoque')
      expect(
        document.getElementById(missingPriceRow.getAttribute('aria-describedby') ?? '')
          ?.textContent,
      ).toBe('Sem preço')
    })

    it('keeps disabled rows focusable and delegates activation to the guarded handler', () => {
      const view = renderSearchedDialog()
      const missingPriceRow = screen.getByRole('button', { name: /Pote de açaí 500 ml/ })

      missingPriceRow.focus()
      fireEvent.click(missingPriceRow)

      expect(document.activeElement).toBe(missingPriceRow)
      expect(missingPriceRow.tabIndex).toBe(0)
      expect(view.handleSelectProduct).toHaveBeenCalledWith(missingPriceProduct)
      expect(screen.getByRole('heading', { name: 'Açaí' })).toBeTruthy()
    })

    it('does not describe available rows and keeps their pressed state', () => {
      renderSearchedDialog()

      const availableRow = screen.getByRole('button', { name: /Açaí\s*Porção/ })

      expect(availableRow.hasAttribute('aria-describedby')).toBe(false)
    })
  })
})
