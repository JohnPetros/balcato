import type { ProductPricingDetails } from '@balcato/core/mrp/domain/structures'

import { useFormatQuantity } from '@/ui/shared/hooks/use-format-quantity'

import type { SuggestedPackaging } from '../../find-suggested-packaging'

export type PriceSuggestionProps = {
  mode?: ProductPricingDetails['mode']
  packaging: SuggestedPackaging
}

export const PriceSuggestion = ({ mode, packaging }: PriceSuggestionProps) => {
  const formatQuantity = useFormatQuantity()
  const label = `${packaging.name} (${formatQuantity(packaging.quantity, packaging.unit)})`

  return (
    <span className='block'>
      {mode === 'resale-by-brand'
        ? `Sugestão: preço da embalagem ${label} da marca principal.`
        : `Sugestão: preço da embalagem de venda ${label}.`}
    </span>
  )
}
