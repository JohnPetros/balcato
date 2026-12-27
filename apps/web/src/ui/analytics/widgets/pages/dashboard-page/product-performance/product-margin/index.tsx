import type { SalesAnalytics } from '@balcato/core/analytics/domain/structures'
import { useFormatCoverage } from '@/ui/shared/hooks/use-format-coverage'

export type ProductMarginProps = {
  product: SalesAnalytics['products']['byNetSales'][number]
}

export const ProductMargin = ({ product }: ProductMarginProps) => {
  const formatCoverage = useFormatCoverage()

  return (
    <p className='text-xs text-muted-foreground'>
      {product.quantity} unidades ·{' '}
      {product.marginPercentage === null
        ? 'margem indisponível'
        : `margem ${product.marginPercentage.toFixed(0)}%`}
      {product.coveragePercentage < 100 ? (
        <>
          {' · '}
          <span className='font-semibold text-warning'>
            cobertura de custos {formatCoverage(product.coveragePercentage)}
          </span>
        </>
      ) : null}
    </p>
  )
}
