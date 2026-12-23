import type { ReactNode } from 'react'

import type { Brand } from '@balcato/core/mrp/domain/entities'

import { Badge } from '@/ui/shadcn/badge'
import { cn } from '@/ui/shared/lib/utils'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type BrandHeadingProps = {
  brand: Brand | undefined
  children?: ReactNode
  className?: string
  isEmpty: boolean
  isPrimaryBrand: boolean
}

export const BrandHeading = ({
  brand,
  children,
  className,
  isEmpty,
  isPrimaryBrand,
}: BrandHeadingProps) => (
  <div className={cn('flex flex-wrap items-center gap-2.5', className)}>
    <h3 className='font-extrabold'>{brand?.name}</h3>
    {isPrimaryBrand ? (
      <Badge className='bg-accent text-primary'>Marca principal</Badge>
    ) : null}
    {isEmpty ? (
      <Badge className='bg-warning-soft text-warning'>
        <Icon name='triangle-alert' /> Fora do PDV
      </Badge>
    ) : null}
    {children}
  </div>
)
