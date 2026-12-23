import type { SalePackagingPricing } from '@balcato/core/mrp/domain/structures'

import { Button } from '@/ui/shadcn/button'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type SalePackagingsHeaderProps = {
  canManage: boolean
  isByBrand: boolean
  isSinglePrice: boolean
  lists: readonly SalePackagingPricing[]
  onAdd?: (target: HTMLElement) => void
  unit: string
}

function getDescription(canManage: boolean, isByBrand: boolean) {
  if (!canManage) {
    return 'Formas de vender este produto no PDV. Só gerentes podem alterar as embalagens.'
  }

  return isByBrand
    ? 'Cada marca tem as suas embalagens. Cada venda baixa do estoque da marca a quantidade da embalagem.'
    : 'Formas de vender este produto no PDV. Cada venda baixa do estoque a quantidade da embalagem.'
}

function getSinglePriceDescription(isByBrand: boolean, unit: string) {
  return isByBrand
    ? `Cada venda baixa 1 ${unit} do estoque da marca. Marca sem preço fica fora do PDV.`
    : `Cada venda baixa 1 ${unit} do estoque. O preço é salvo ao sair do campo.`
}

function getCountLabel(lists: readonly SalePackagingPricing[], isByBrand: boolean) {
  if (!isByBrand) return `(${lists[0]?.salePackagings.length ?? 0})`

  return `(${lists.length} ${lists.length === 1 ? 'marca' : 'marcas'})`
}

export const SalePackagingsHeader = ({
  canManage,
  isByBrand,
  isSinglePrice,
  lists,
  onAdd,
  unit,
}: SalePackagingsHeaderProps) => (
  <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
    <div>
      <h2 className='text-lg font-extrabold' id='sale-packagings-title'>
        {isSinglePrice ? (
          'Preço de revenda'
        ) : (
          <>
            Embalagens de venda{' '}
            <span className='ml-1 text-sm font-medium text-muted-foreground'>
              {getCountLabel(lists, isByBrand)}
            </span>
          </>
        )}
      </h2>
      <p className='mt-1 text-sm text-muted-foreground'>
        {isSinglePrice
          ? getSinglePriceDescription(isByBrand, unit)
          : getDescription(canManage, isByBrand)}
      </p>
    </div>
    {onAdd ? (
      <Button
        className='min-h-11 w-full sm:w-auto'
        onClick={(event) => onAdd(event.currentTarget)}
        type='button'
      >
        <Icon name='plus' /> Adicionar embalagem
      </Button>
    ) : null}
  </div>
)
