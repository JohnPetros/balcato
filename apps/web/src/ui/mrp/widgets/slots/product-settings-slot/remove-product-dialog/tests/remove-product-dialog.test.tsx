import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ProductFaker } from '@balcato/core/mrp/domain/entities/fakers'

import { RemoveProductDialog } from '../index'
import { SalePackagingsImpactRow } from '../sale-packagings-impact-row'
import { useRemoveProductDialog } from '../use-remove-product-dialog'

vi.mock('../use-remove-product-dialog', () => ({ useRemoveProductDialog: vi.fn() }))
const useRemoveProductDialogMock = vi.mocked(useRemoveProductDialog)

describe('RemoveProductDialog', () => {
  afterEach(cleanup)

  it('names retained history and keeps the confirm action local', () => {
    const confirm = vi.fn()
    useRemoveProductDialogMock.mockReturnValue({
      handleConfirm: confirm,
      handleOpenChange: vi.fn(),
      isLoadingProductRemovalImpact: false,
      isPendingProductRemovalImpact: false,
      isRefreshingProductRemovalImpact: false,
      hasProductRemovalImpactError: false,
      productRemovalImpactError: null,
      retryProductRemovalImpact: vi.fn(),
      isRemovingProduct: false,
      removeProductError: null,
      productRemovalImpact: {
        productName: 'Açaí',
        removable: {
          brands: 1,
          balances: 2,
          ownedRecipe: 0,
          sizes: 1,
          salePackagings: 6,
          ownedAccompanimentLinks: 0,
          consumingRecipeLinks: 1,
          inverseAccompanimentLinks: 0,
        },
        retainedHistory: { stockTransactions: 4, productions: 1, orders: 2 },
      },
    })
    render(
      <RemoveProductDialog
        onOpenChange={vi.fn()}
        open
        product={ProductFaker.fake({ name: 'Açaí' })}
      />,
    )
    expect(screen.getByText(/Nenhuma remoção parcial será feita/)).toBeTruthy()
    expect(screen.getByText('Receita própria')).toBeTruthy()
    expect(screen.getByText('Acompanhamentos do produto')).toBeTruthy()
    expect(screen.getByText('6 embalagens de venda')).toBeTruthy()
    screen.getByRole('button', { name: 'Remover produto' }).click()
    expect(confirm).toHaveBeenCalledOnce()
  })
})

describe('SalePackagingsImpactRow', () => {
  afterEach(cleanup)

  it.each([
    [0, '0 embalagens de venda'],
    [1, '1 embalagem de venda'],
    [6, '6 embalagens de venda'],
  ])('counts %i sale packaging(s)', (count, text) => {
    const { container } = render(<SalePackagingsImpactRow count={count} />)

    expect(container.textContent).toBe(text)
  })
})
