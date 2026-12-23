import type { ReactNode } from 'react'

import type { SalePackaging } from '@balcato/core/mrp/domain/entities'

import { Button } from '@/ui/shadcn/button'
import { Switch } from '@/ui/shadcn/switch'
import { cn } from '@/ui/shared/lib/utils'
import { Icon } from '@/ui/shared/widgets/components/icon'

import { SINGLE_PRICE_COLUMNS } from '../single-price-columns'
import { SinglePriceField } from './single-price-field'
import { useSinglePriceRow } from './use-single-price-row'

// The pseudo-element grows the 24px switch to a 44px touch target.
const SWITCH_CLASS =
  'relative data-checked:bg-(--success-vivid) after:absolute after:inset-x-0 after:-inset-y-2.5'

export type SinglePriceRowProps = {
  accessibleLabel: string
  brandId?: string
  children?: ReactNode
  isTableRow?: boolean
  onAddPackaging: (target: HTMLElement) => void
  onStatusChange: (salePackagingId: string, isActive: boolean) => void
  pendingStatus?: boolean
  productId: string
  salePackaging?: SalePackaging
}

export const SinglePriceRow = ({
  accessibleLabel,
  brandId,
  children,
  isTableRow,
  onAddPackaging,
  onStatusChange,
  pendingStatus,
  productId,
  salePackaging,
}: SinglePriceRowProps) => {
  const { error, isSaving, value, handleBlur, handleChange, handleKeyDown } =
    useSinglePriceRow({ brandId, productId, salePackaging })
  const isActive = pendingStatus ?? salePackaging?.isActive
  const switchLabel = `${accessibleLabel}: venda no PDV ativa`

  // A brand shares its line with the price; a lone price stacks, as drawn.
  const layout = !children
    ? 'grid justify-items-start gap-3'
    : isTableRow
      ? cn('grid gap-3', SINGLE_PRICE_COLUMNS)
      : 'flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5'

  return (
    <div className={layout}>
      {children}
      <div
        className={cn('flex flex-wrap items-center gap-4', isTableRow && 'xl:contents')}
      >
        <SinglePriceField
          error={error}
          errorId={`single-price-${brandId ?? productId}-error`}
          isSaving={isSaving}
          label={accessibleLabel}
          onBlur={handleBlur}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          value={value}
        />
        {salePackaging ? (
          <span className='flex items-center gap-3 text-sm font-semibold'>
            <Switch
              aria-label={switchLabel}
              checked={isActive}
              className={SWITCH_CLASS}
              disabled={pendingStatus !== undefined}
              onCheckedChange={(checked) => onStatusChange(salePackaging.id, checked)}
            />
            <span className={isActive ? undefined : 'text-muted-foreground'}>
              {isActive ? 'Ativa' : 'Inativa · fora do PDV'}
            </span>
          </span>
        ) : isTableRow ? (
          // Keeps the action in its column when there is no price to switch.
          <span aria-hidden='true' className='hidden xl:block' />
        ) : null}
      </div>
      <Button
        className='min-h-11 justify-start border-0 px-0 text-xs font-bold text-primary'
        onClick={(event) => onAddPackaging(event.currentTarget)}
        type='button'
        variant='link'
      >
        <Icon className='size-3.5' name='plus' /> Vender também em pacotes ou caixas
      </Button>
    </div>
  )
}
