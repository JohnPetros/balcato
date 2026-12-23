import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ProductFaker } from '@balcato/core/mrp/domain/entities/fakers'

import { UnitChangeDialog } from '../index'
import { useUnitChangeDialog } from '../use-unit-change-dialog'

vi.mock('../use-unit-change-dialog', () => ({ useUnitChangeDialog: vi.fn() }))
const hookMock = vi.mocked(useUnitChangeDialog)
const product = ProductFaker.fake({ unit: 'g' })

const baseState = {
  hasUnitChangePreviewError: false,
  isChangingProductUnit: false,
  isLoadingUnitChangePreview: false,
  isPendingUnitChangePreview: false,
  isRefreshingUnitChangePreview: false,
  retryUnitChangePreview: vi.fn(),
  handleOpenChange: vi.fn(),
  handleConfirm: vi.fn(),
  changeProductUnitError: null,
  unitChangePreviewError: null,
  impactRows: [],
  unaffectedLabels: [],
}

describe('UnitChangeDialog', () => {
  afterEach(cleanup)

  it('renders the impact and confirms a numeric-preserving unit change', () => {
    const confirm = vi.fn()
    hookMock.mockReturnValue({
      ...baseState,
      handleConfirm: confirm,
      unitChangePreview: {
        currentUnit: 'g',
        targetUnit: 'kg',
        affected: {
          balances: 2,
          brands: [],
          recipeYields: 1,
          recipeIngredients: 3,
          sizes: 0,
          salePackagings: [],
          accompanimentLinks: 0,
          hasIdealStock: true,
          hasCurrentUnitCost: true,
        },
      },
      impactRows: [
        { label: 'Saldos', value: 2 },
        {
          label: 'Embalagens de venda',
          value: 2,
          items: [
            { id: 'packaging-1', label: 'Unidade · 250 g', nextQuantity: '250 kg' },
            {
              id: 'packaging-2',
              label: 'Kibon · Pack com 6 · 1500 g',
              nextQuantity: '1500 kg',
            },
          ],
        },
      ],
      unaffectedLabels: ['Tamanhos', 'Acompanhamentos'],
    })
    render(
      <UnitChangeDialog
        currentUnit='g'
        onOpenChange={vi.fn()}
        open
        product={product}
        targetUnit='kg'
      />,
    )
    expect(screen.getByText('O que será atualizado')).toBeTruthy()
    const packagings = screen.getByRole('list', { name: 'Embalagens de venda' })
    expect(
      Array.from(packagings.querySelectorAll('li'), (item) => item.textContent),
    ).toEqual(['Unidade · 250 g → 250 kg', 'Kibon · Pack com 6 · 1500 g → 1500 kg'])
    expect(screen.getByText('Sem impacto:').parentElement?.textContent).toBe(
      'Sem impacto: Tamanhos, Acompanhamentos',
    )
    expect(screen.queryByRole('note')).toBeNull()
    screen.getByRole('button', { name: 'Alterar unidade' }).click()
    expect(confirm).toHaveBeenCalledOnce()
  })

  it('confirms a cross-dimension unit change without asking for factors', () => {
    const confirm = vi.fn()
    hookMock.mockReturnValue({
      ...baseState,
      handleConfirm: confirm,
      unitChangePreview: {
        currentUnit: 'g',
        targetUnit: 'un',
        affected: {
          balances: 1,
          brands: [],
          recipeYields: 0,
          recipeIngredients: 0,
          sizes: 0,
          salePackagings: [],
          accompanimentLinks: 0,
          hasIdealStock: false,
          hasCurrentUnitCost: false,
        },
      },
      impactRows: [{ label: 'Saldos', value: 1 }],
      unaffectedLabels: [],
    })
    render(
      <UnitChangeDialog
        currentUnit='g'
        onOpenChange={vi.fn()}
        open
        product={product}
        targetUnit='un'
      />,
    )
    expect(
      screen.getAllByText(/sem alterar os valores numéricos existentes/i),
    ).not.toHaveLength(0)
    screen.getByRole('button', { name: 'Alterar unidade' }).click()
    expect(confirm).toHaveBeenCalledOnce()
    expect(screen.queryByRole('textbox', { name: /fator/i })).toBeNull()
    expect(screen.queryByText('Sem impacto:')).toBeNull()
  })
})
