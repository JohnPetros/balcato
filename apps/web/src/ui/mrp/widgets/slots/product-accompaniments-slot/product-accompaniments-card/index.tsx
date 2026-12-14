import type {
  ProductAccompanimentDetails,
  ProductAccompanimentsDetails,
} from '@balcato/core/mrp/domain/structures'

import { Button } from '@/ui/shadcn/button'
import { Card, CardContent, CardHeader } from '@/ui/shadcn/card'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { ProductAccompanimentsTable } from '../product-accompaniments-table'

export type ProductAccompanimentsCardProps = {
  canManage?: boolean
  details: ProductAccompanimentsDetails
  onAdd: () => void
  onEdit: (item: ProductAccompanimentDetails) => void
  onRemove: (item: ProductAccompanimentDetails) => void
}

export const ProductAccompanimentsCard = ({
  canManage = true,
  details,
  onAdd,
  onEdit,
  onRemove,
}: ProductAccompanimentsCardProps) => (
  <Card className='overflow-hidden rounded-2xl shadow-card'>
    <CardHeader className='flex flex-col gap-3 border-b border-border-soft px-5 py-5 sm:flex-row sm:items-start sm:justify-between'>
      <div>
        <h2 className='text-lg font-extrabold'>
          Acompanhamentos{' '}
          <span className='text-sm font-semibold text-muted-foreground'>
            ({details.accompaniments.length})
          </span>
        </h2>
        <p className='mt-1 text-sm text-muted-foreground'>
          Itens oferecidos junto a este produto no PDV. Cada vínculo tem o seu preço.
          Itens globais aparecem em todas as porções.
        </p>
      </div>
      {canManage ? (
        <Button className='min-h-10 shadow-primary' onClick={onAdd} type='button'>
          <Icon name='plus' /> Vincular Acompanhamento
        </Button>
      ) : null}
    </CardHeader>
    <CardContent className='p-0'>
      <ProductAccompanimentsTable
        canManage={canManage}
        items={details.accompaniments}
        onEdit={onEdit}
        onRemove={onRemove}
      />
    </CardContent>
  </Card>
)
