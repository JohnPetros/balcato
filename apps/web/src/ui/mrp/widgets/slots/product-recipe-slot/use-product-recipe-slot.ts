import { useEffect, useState } from 'react'
import type { RecipeIngredientDetails } from '@balcato/core/mrp/domain/structures'
import { useProductRecipeQuery } from '@/ui/mrp/hooks/use-product-recipe-query'
import { useProductStockQuery } from '@/ui/mrp/hooks/use-product-stock-query'
import { useNavigation } from '@/ui/shared/hooks/use-navigation'

export type RecipeSlotAction =
  | { kind: 'add' | 'produce' }
  | { kind: 'edit' | 'remove'; ingredient: RecipeIngredientDetails }

export function useProductRecipeSlot(productId: string) {
  const {
    data: productStock,
    isFetching: isProductFetching,
    isPending: isProductPending,
  } = useProductStockQuery(productId)
  const isManufacturable =
    productStock?.product.categories.includes('manufacturable') ?? false
  const {
    data: recipeDetails,
    isError: hasRecipeError,
    isPending: isRecipePending,
    isFetching: isRecipeFetching,
    refetch: refetchRecipe,
  } = useProductRecipeQuery(productId, isManufacturable)
  const { navigateTo, navigateToPath } = useNavigation()
  const [selectedAction, setSelectedAction] = useState<RecipeSlotAction>()

  function handleAddAction() {
    setSelectedAction({ kind: 'add' })
  }
  function handleEditAction(ingredient: RecipeIngredientDetails) {
    setSelectedAction({ kind: 'edit', ingredient })
  }
  function handleProduceAction() {
    setSelectedAction({ kind: 'produce' })
  }
  function handleRemoveAction(ingredient: RecipeIngredientDetails) {
    setSelectedAction({ kind: 'remove', ingredient })
  }

  useEffect(() => {
    if (productStock && !isManufacturable) {
      void navigateToPath(`/products/${productId}/stock`)
    }
  }, [isManufacturable, navigateToPath, productId, productStock])
  function handleBack() {
    void navigateTo('products')
  }
  function handleActionOpenChange(open: boolean) {
    if (!open) setSelectedAction(undefined)
  }
  function handleActionSuccess() {
    setSelectedAction(undefined)
    void refetchRecipe()
  }
  return {
    details: recipeDetails,
    isError: hasRecipeError,
    isLoading: isProductPending || (isManufacturable && isRecipePending),
    isRefreshing:
      (isProductFetching && Boolean(productStock)) ||
      (isManufacturable && isRecipeFetching && Boolean(recipeDetails)),
    isUnsupported: Boolean(productStock && !isManufacturable),
    product: productStock?.product ?? recipeDetails?.product,
    selectedAction,
    handleActionOpenChange,
    handleActionSuccess,
    handleBack,
    handleAddAction,
    handleEditAction,
    handleProduceAction,
    handleRemoveAction,
    handleRetry: () => void refetchRecipe(),
  }
}
