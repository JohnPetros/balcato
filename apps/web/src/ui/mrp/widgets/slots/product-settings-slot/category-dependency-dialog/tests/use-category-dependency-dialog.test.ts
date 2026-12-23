import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { BrandFaker, SalePackagingFaker } from '@balcato/core/mrp/domain/entities/fakers'
import type { ProductCategoryDependency } from '@balcato/core/mrp/domain/structures'

import { productPortionsRoute, ROUTES } from '@/constants/routes'
import { useProductPricingQuery } from '@/ui/mrp/hooks/use-product-pricing-query'
import { useNavigation } from '@/ui/shared/hooks/use-navigation'

import { useCategoryDependencyDialog } from '../use-category-dependency-dialog'

vi.mock('@/ui/mrp/hooks/use-product-pricing-query', () => ({
  useProductPricingQuery: vi.fn(),
}))
vi.mock('@/ui/shared/hooks/use-navigation', () => ({ useNavigation: vi.fn() }))

const useNavigationMock = vi.mocked(useNavigation)
const useProductPricingQueryMock = vi.mocked(useProductPricingQuery)
const retryPricing = vi.fn()
const salePackagingDependency = {
  kind: 'sale-packaging' as const,
  productId: 'product-1',
  productName: 'Açaí',
  salePackagingCount: 2,
}
const baseProps = {
  category: 'ingredient' as const,
  dependencies: [],
  isPending: false,
  onConfirm: vi.fn(),
  onOpenChange: vi.fn(),
  open: true,
  productId: 'product-1',
  productName: 'Açaí',
  savedCategories: ['ingredient'] as const,
  canRemove: false,
  isLoading: false,
  isRefreshing: true,
  onRetry: vi.fn(),
}

describe('useCategoryDependencyDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useProductPricingQueryMock.mockReturnValue({
      pricing: undefined,
      pricingError: false,
      isLoadingPricing: true,
      isRefreshingPricing: false,
      retryPricing,
    })
  })

  it.each([
    {
      dependency: {
        kind: 'consuming-recipe',
        productId: 'recipe-1',
        productName: 'Receita consumidora',
      },
      expectedPath: `${ROUTES.productDetailsRecipe.replace('$productId', 'recipe-1')}?retryCategory=ingredient&retryDependency=consuming-recipe&retryProductId=product-1`,
    },
    {
      dependency: {
        kind: 'owned-recipe',
        productId: 'recipe-2',
        productName: 'Receita própria',
      },
      expectedPath: `${ROUTES.productDetailsRecipe.replace('$productId', 'recipe-2')}?retryCategory=ingredient&retryDependency=owned-recipe&retryProductId=product-1`,
    },
    {
      dependency: {
        kind: 'portion-size',
        productId: 'portion-1',
        productName: 'Porção média',
        sizeCount: 2,
      },
      expectedPath: `${ROUTES.productDetailsPrices.replace('$productId', 'portion-1')}?retryCategory=ingredient&retryDependency=portion-size&retryProductId=product-1&focus=sizes`,
    },
    {
      dependency: {
        kind: 'portion-accompaniment',
        productId: 'portion-2',
        productName: 'Acompanhamentos',
        linkCount: 3,
      },
      expectedPath: `${ROUTES.productDetailsAccompaniments.replace('$productId', 'portion-2')}?retryCategory=ingredient&retryDependency=portion-accompaniment&retryProductId=product-1`,
    },
    {
      dependency: {
        kind: 'accompaniment-user',
        productId: 'product-2',
        productName: 'Açaí tropical',
      },
      expectedPath: `${ROUTES.products}?retryCategory=ingredient&retryDependency=accompaniment-user&retryProductId=product-1&usedAsAccompanimentId=product-1`,
    },
    {
      dependency: {
        kind: 'sale-packaging',
        productId: 'resale-1',
        productName: 'Revenda',
        salePackagingCount: 1,
      },
      expectedPath: `${ROUTES.productDetailsPrices.replace('$productId', 'resale-1')}?retryCategory=ingredient&retryDependency=sale-packaging&retryProductId=product-1&focus=sale-packagings`,
    },
  ] satisfies ReadonlyArray<{
    dependency: ProductCategoryDependency
    expectedPath: string
  }>)(
    'maps $dependency.kind to its owning route with retry context',
    ({ dependency, expectedPath }) => {
      const navigateToPath = vi.fn()
      useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath })
      const { result } = renderHook(() => useCategoryDependencyDialog(baseProps))

      result.current.handleDependencyAction(dependency)

      expect(navigateToPath).toHaveBeenCalledWith(expectedPath)
    },
  )

  it('opens the Porções tab of an Accompaniment without the Portion category with the retry parameters', () => {
    const navigateToPath = vi.fn()
    useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath })
    const { result } = renderHook(() =>
      useCategoryDependencyDialog({
        ...baseProps,
        category: 'accompaniment',
        productId: 'accompaniment-1',
        savedCategories: ['accompaniment'],
      }),
    )

    result.current.handleDependencyAction({
      kind: 'accompaniment-user',
      productId: 'portion-1',
      productName: 'Açaí tropical',
    })

    expect(navigateToPath).toHaveBeenCalledWith(
      `${productPortionsRoute('accompaniment-1')}?retryCategory=accompaniment&retryDependency=accompaniment-user&retryProductId=accompaniment-1`,
    )
  })

  it.each([
    [['accompaniment', 'resale']],
    [['accompaniment', 'manufacturable', 'ingredient']],
  ])('opens the Porções tab for the saved categories %j', (savedCategories) => {
    const navigateToPath = vi.fn()
    useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath })
    const { result } = renderHook(() =>
      useCategoryDependencyDialog({
        ...baseProps,
        category: 'accompaniment',
        productId: 'accompaniment-1',
        savedCategories: savedCategories as never,
      }),
    )

    result.current.handleDependencyAction({
      kind: 'accompaniment-user',
      productId: 'portion-1',
      productName: 'Açaí tropical',
    })

    expect(navigateToPath).toHaveBeenCalledTimes(1)
    expect(navigateToPath.mock.calls[0]?.[0]).toMatch(
      /^\/products\/accompaniment-1\/portions\?retryCategory=accompaniment/,
    )
  })

  it('keeps the filtered Products listing for a legacy product that is also a Portion', () => {
    const navigateToPath = vi.fn()
    useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath })
    const { result } = renderHook(() =>
      useCategoryDependencyDialog({
        ...baseProps,
        category: 'accompaniment',
        productId: 'accompaniment-1',
        savedCategories: ['portion', 'accompaniment'],
      }),
    )

    result.current.handleDependencyAction({
      kind: 'accompaniment-user',
      productId: 'portion-1',
      productName: 'Açaí tropical',
    })

    expect(navigateToPath).toHaveBeenCalledWith(
      `${ROUTES.products}?retryCategory=accompaniment&retryDependency=accompaniment-user&retryProductId=accompaniment-1&usedAsAccompanimentId=accompaniment-1`,
    )
  })

  it('ignores the unsaved category change and decides by the saved categories only', () => {
    const navigateToPath = vi.fn()
    useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath })
    const { result } = renderHook(() =>
      useCategoryDependencyDialog({
        ...baseProps,
        category: 'accompaniment',
        productId: 'accompaniment-1',
        savedCategories: ['accompaniment', 'ingredient'],
      }),
    )

    result.current.handleDependencyAction({
      kind: 'accompaniment-user',
      productId: 'portion-1',
      productName: 'Açaí tropical',
    })

    expect(navigateToPath.mock.calls[0]?.[0]).toContain(
      '/products/accompaniment-1/portions?',
    )
  })

  it('does not close while a removal confirmation is pending', () => {
    const onOpenChange = vi.fn()
    useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath: vi.fn() })
    const { result } = renderHook(() =>
      useCategoryDependencyDialog({ ...baseProps, isPending: true, onOpenChange }),
    )

    result.current.handleOpenChange(false)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('forwards open and close changes when removal is not pending', () => {
    const onOpenChange = vi.fn()
    useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath: vi.fn() })
    const { result } = renderHook(() =>
      useCategoryDependencyDialog({ ...baseProps, onOpenChange }),
    )

    result.current.handleOpenChange(false)
    result.current.handleOpenChange(true)

    expect(onOpenChange).toHaveBeenNthCalledWith(1, false)
    expect(onOpenChange).toHaveBeenNthCalledWith(2, true)
  })

  it('lists the packagings of every brand and opens Prices on them', () => {
    const navigateToPath = vi.fn()
    useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath })
    const brand = BrandFaker.fake({ name: 'Kibon' })
    const unit = SalePackagingFaker.fake({ name: 'Unidade', price: 6 })
    const box = SalePackagingFaker.fake({ name: 'Caixa', price: 60, isActive: false })
    useProductPricingQueryMock.mockReturnValue({
      pricing: {
        salePackagingLists: [
          { brand, isPrimaryBrand: true, salePackagings: [unit, box] },
        ],
      },
      pricingError: true,
      isLoadingPricing: false,
      isRefreshingPricing: true,
      retryPricing,
    } as never)
    const { result } = renderHook(() =>
      useCategoryDependencyDialog({
        ...baseProps,
        category: 'resale',
        dependencies: [salePackagingDependency],
      }),
    )

    expect(useProductPricingQueryMock).toHaveBeenCalledWith('product-1')
    expect(result.current.salePackagings).toEqual([
      { brandName: 'Kibon', id: unit.id, name: 'Unidade', price: 6 },
      { brandName: 'Kibon', id: box.id, name: 'Caixa', price: 60 },
    ])
    expect(result.current.hasPackagingsError).toBe(true)
    expect(result.current.isRefreshingPackagings).toBe(true)

    result.current.handleRetryPackagings()
    result.current.handleViewPackagings()

    expect(retryPricing).toHaveBeenCalledOnce()
    expect(navigateToPath).toHaveBeenCalledWith(
      `${ROUTES.productDetailsPrices.replace('$productId', 'product-1')}?retryCategory=resale&retryDependency=sale-packaging&retryProductId=product-1&focus=sale-packagings`,
    )
  })

  it.each([
    ['the impact is loading', { isLoading: true }],
    ['the impact failed', { error: 'Não foi possível carregar os vínculos.' }],
    ['nothing depends on sale packagings', { dependencies: [] }],
  ])('does not read the pricing while %s', (_, overrides) => {
    const navigateToPath = vi.fn()
    useNavigationMock.mockReturnValue({ navigateTo: vi.fn(), navigateToPath })
    const { result } = renderHook(() =>
      useCategoryDependencyDialog({
        ...baseProps,
        category: 'resale',
        dependencies: [salePackagingDependency],
        ...overrides,
      }),
    )

    result.current.handleViewPackagings()

    expect(useProductPricingQueryMock).toHaveBeenCalledWith('')
    expect(result.current.salePackagingDependency).toBeUndefined()
    expect(result.current.salePackagings).toEqual([])
    expect(navigateToPath).not.toHaveBeenCalled()
  })
})
