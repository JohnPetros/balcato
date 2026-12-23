import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  ProductFaker,
  SalePackagingFaker,
} from '@balcato/core/mrp/domain/entities/fakers'
import { UserProfile } from '@balcato/core/identity/domain/structures'

import { ProductPricingSlot } from '../index'
import { useProductPricingSlot } from '../use-product-pricing-slot'
import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'

vi.mock('@/ui/mrp/widgets/pages/product-details-page', () => ({
  ProductDetailsPage: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))

vi.mock('../use-product-pricing-slot', () => ({
  useProductPricingSlot: vi.fn(),
}))
vi.mock('@/ui/mrp/hooks/use-update-sale-packaging-action', () => ({
  useUpdateSalePackagingAction: () => ({ updateSalePackaging: vi.fn() }),
}))
vi.mock('@/ui/shared/hooks/use-toast', () => ({
  useToast: () => ({ showErrorToast: vi.fn() }),
}))
vi.mock('@/ui/shared/hooks/use-auth-context', () => ({ useAuthContext: vi.fn() }))

const useProductPricingSlotMock = vi.mocked(useProductPricingSlot)
const useAuthContextMock = vi.mocked(useAuthContext)

describe('ProductPricingSlot', () => {
  afterEach(cleanup)
  beforeEach(() => {
    useAuthContextMock.mockReturnValue({
      account: { profile: UserProfile.Manager },
    } as never)
    useProductPricingSlotMock.mockReturnValue({
      handleActionOpenChange: vi.fn(),
      handleActionSuccess: vi.fn(async () => undefined),
      handleAdd: vi.fn(),
      handleAddSalePackaging: vi.fn(),
      handleBack: vi.fn(),
      handleEdit: vi.fn(),
      handleEditSalePackaging: vi.fn(),
      handleRemove: vi.fn(),
      handleRemoveSalePackaging: vi.fn(),
      handleRetry: vi.fn(),
      pricingError: false,
      isLoadingPricing: false,
      isRefreshingPricing: false,
      pricing: {
        mode: 'portion',
        product: ProductFaker.fake({ categories: ['portion'], name: 'Açaí' }),
        salePackagingLists: [],
        sizes: [],
        accompanimentPrice: null,
        suggestedAccompanimentPrice: null,
      },
      selectedAction: undefined,
    })
  })

  it('renders the loading state through the pricing slot boundary', () => {
    useProductPricingSlotMock.mockReturnValue({
      ...useProductPricingSlotMock.mock.results[0]?.value,
      handleActionOpenChange: vi.fn(),
      handleActionSuccess: vi.fn(async () => undefined),
      handleAdd: vi.fn(),
      handleAddSalePackaging: vi.fn(),
      handleBack: vi.fn(),
      handleEdit: vi.fn(),
      handleEditSalePackaging: vi.fn(),
      handleRemove: vi.fn(),
      handleRemoveSalePackaging: vi.fn(),
      handleRetry: vi.fn(),
      pricingError: false,
      isLoadingPricing: true,
      isRefreshingPricing: false,
      pricing: undefined,
      selectedAction: undefined,
    })

    render(<ProductPricingSlot productId='product-1' />)

    expect(
      screen.getByRole('status', { name: 'Carregando preços do produto' }),
    ).toBeTruthy()
  })

  it('renders the Portion empty action and accessible section heading', () => {
    render(<ProductPricingSlot productId='product-1' />)

    expect(screen.getByRole('heading', { name: 'Tamanhos e preços' })).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Adicionar primeiro tamanho' }),
    ).toBeTruthy()
  })

  it('keeps pricing facts readable and hides size management for Operators', () => {
    useAuthContextMock.mockReturnValue({
      account: { profile: UserProfile.Operator },
    } as never)
    useProductPricingSlotMock.mockReturnValue({
      handleActionOpenChange: vi.fn(),
      handleActionSuccess: vi.fn(async () => undefined),
      handleAdd: vi.fn(),
      handleAddSalePackaging: vi.fn(),
      handleBack: vi.fn(),
      handleEdit: vi.fn(),
      handleEditSalePackaging: vi.fn(),
      handleRemove: vi.fn(),
      handleRemoveSalePackaging: vi.fn(),
      handleRetry: vi.fn(),
      pricingError: false,
      isLoadingPricing: false,
      isRefreshingPricing: false,
      pricing: {
        mode: 'portion',
        product: ProductFaker.fake({ categories: ['portion'], name: 'Açaí' }),
        salePackagingLists: [],
        sizes: [],
        accompanimentPrice: null,
        suggestedAccompanimentPrice: null,
      },
      selectedAction: { kind: 'add' },
    })
    render(<ProductPricingSlot productId='product-1' />)
    expect(screen.getByRole('heading', { name: 'Tamanhos e preços' })).toBeTruthy()
    expect(screen.getByText('Nenhum tamanho cadastrado')).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Adicionar primeiro tamanho' }),
    ).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  const resalePricing = {
    mode: 'resale-single',
    product: ProductFaker.fake({ categories: ['resale'], name: 'Açaí avulso' }),
    salePackagingLists: [
      {
        isPrimaryBrand: false,
        salePackagings: [SalePackagingFaker.fake({ name: 'Unidade', price: 9.5 })],
      },
    ],
    sizes: [],
    accompanimentPrice: null,
    suggestedAccompanimentPrice: null,
  }

  it('shows sale packaging facts without editable controls for Operators', () => {
    useAuthContextMock.mockReturnValue({
      account: { profile: UserProfile.Operator },
    } as never)
    useProductPricingSlotMock.mockReturnValue({
      handleActionOpenChange: vi.fn(),
      handleActionSuccess: vi.fn(async () => undefined),
      handleAdd: vi.fn(),
      handleAddSalePackaging: vi.fn(),
      handleBack: vi.fn(),
      handleEdit: vi.fn(),
      handleEditSalePackaging: vi.fn(),
      handleRemove: vi.fn(),
      handleRemoveSalePackaging: vi.fn(),
      handleRetry: vi.fn(),
      pricingError: false,
      isLoadingPricing: false,
      isRefreshingPricing: false,
      pricing: resalePricing,
      selectedAction: undefined,
    } as never)
    render(<ProductPricingSlot productId='product-1' />)
    expect(screen.getByRole('heading', { name: 'Embalagens de venda (1)' })).toBeTruthy()
    expect(screen.getByText('Ativa')).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByRole('switch')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('delegates the sale packaging actions of a Manager to the slot hook', () => {
    const handleAddSalePackaging = vi.fn()
    const handleEditSalePackaging = vi.fn()
    const handleRemoveSalePackaging = vi.fn()
    const salePackaging = resalePricing.salePackagingLists[0]?.salePackagings[0]
    useProductPricingSlotMock.mockReturnValue({
      handleAddSalePackaging,
      handleEditSalePackaging,
      handleRemoveSalePackaging,
      handleActionOpenChange: vi.fn(),
      isLoadingPricing: false,
      // A second packaging keeps the card on the packaging table.
      pricing: {
        ...resalePricing,
        salePackagingLists: [
          {
            isPrimaryBrand: false,
            salePackagings: [
              salePackaging,
              SalePackagingFaker.fake({ id: 'pack', name: 'Pack', quantity: 6 }),
            ],
          },
        ],
      },
      selectedAction: undefined,
    } as never)
    render(<ProductPricingSlot productId='product-1' />)

    const add = screen.getByRole('button', { name: 'Adicionar embalagem' })
    fireEvent.click(add)
    const edit = screen.getByRole('button', { name: 'Editar Unidade' })
    fireEvent.click(edit)
    const remove = screen.getByRole('button', { name: 'Remover Unidade' })
    fireEvent.click(remove)

    expect(handleAddSalePackaging).toHaveBeenCalledWith(undefined, add)
    expect(handleEditSalePackaging).toHaveBeenCalledWith(salePackaging, undefined, edit)
    expect(handleRemoveSalePackaging).toHaveBeenCalledWith(salePackaging, remove)
  })
})
