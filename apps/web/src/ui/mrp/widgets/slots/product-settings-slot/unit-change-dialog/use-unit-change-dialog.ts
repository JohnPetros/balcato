import type { Product } from '@balcato/core/mrp/domain/entities'
import type {
  ProductUnit,
  ProductUnitChangePreview,
} from '@balcato/core/mrp/domain/structures'

import { useChangeProductUnitAction } from '@/ui/mrp/hooks/use-change-product-unit-action'
import { usePreviewProductUnitChangeQuery } from '@/ui/mrp/hooks/use-preview-product-unit-change-query'
import { useFormatQuantity } from '@/ui/shared/hooks/use-format-quantity'
import { showErrorToast } from '@/ui/shared/notifications'

export type UnitChangeDialogProps = {
  currentUnit: ProductUnit
  onOpenChange: (open: boolean) => void
  open: boolean
  product: Product
  targetUnit: ProductUnit
}

type FormatQuantity = ReturnType<typeof useFormatQuantity>

export function useUnitChangeDialog(props: UnitChangeDialogProps) {
  const preview = usePreviewProductUnitChangeQuery(
    props.product.id,
    props.targetUnit,
    props.open,
  )
  const action = useChangeProductUnitAction(props.product.id)
  const formatQuantity = useFormatQuantity()
  const isChangingProductUnit = action.isChangingProductUnit
  const impact = getImpact(preview.unitChangePreview?.affected, props, formatQuantity)

  async function handleConfirm() {
    if (!preview.unitChangePreview) return
    try {
      await action.changeProductUnit({
        targetUnit: props.targetUnit,
        expectedUpdatedAt: props.product.updatedAt,
      })
      props.onOpenChange(false)
    } catch {
      showErrorToast('Não foi possível alterar a unidade. Tente novamente.')
    }
  }

  function handleOpenChange(open: boolean) {
    if (isChangingProductUnit) return
    props.onOpenChange(open)
  }

  return {
    ...preview,
    ...impact,
    changeProductUnitError: action.changeProductUnitError,
    handleConfirm,
    handleOpenChange,
    isChangingProductUnit,
  }
}

// Categories with something to update get a row. The others share one line.
function getImpact(
  affected: ProductUnitChangePreview['affected'] | undefined,
  { currentUnit, targetUnit }: UnitChangeDialogProps,
  formatQuantity: FormatQuantity,
) {
  if (!affected) return { impactRows: [], unaffectedLabels: [] }

  // A unit change keeps every number: only the unit after the arrow is new.
  const packagings = affected.salePackagings.map(
    ({ brandName, name, quantity, salePackagingId }) => ({
      id: salePackagingId,
      label: [brandName, name, formatQuantity(quantity, currentUnit)]
        .filter(Boolean)
        .join(' · '),
      nextQuantity: formatQuantity(quantity, targetUnit),
    }),
  )
  const categories = [
    { label: 'Saldos', value: affected.balances },
    { label: 'Ingredientes em receitas', value: affected.recipeIngredients },
    { label: 'Rendimentos de receitas', value: affected.recipeYields },
    { label: 'Tamanhos', value: affected.sizes },
    { label: 'Embalagens de venda', value: packagings.length, items: packagings },
    { label: 'Acompanhamentos', value: affected.accompanimentLinks },
  ]

  return {
    impactRows: categories.filter(({ value }) => value > 0),
    unaffectedLabels: categories
      .filter(({ value }) => value === 0)
      .map(({ label }) => label),
  }
}
