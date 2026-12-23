import type { SalePackagingRemovalImpact } from '@balcato/core/mrp/domain/structures'

import { Button } from '@/ui/shadcn/button'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type RemovalImpactProps = {
  combos?: SalePackagingRemovalImpact['combos']
  hasError: boolean
  isLoading: boolean
  onRetry: () => void
}

export const RemovalImpact = ({
  combos,
  hasError,
  isLoading,
  onRetry,
}: RemovalImpactProps) => {
  if (isLoading) {
    return (
      <p className='text-sm text-muted-foreground' role='status'>
        Verificando os combos que exigem esta embalagem…
      </p>
    )
  }

  if (hasError) {
    return (
      <div className='grid justify-items-start gap-2' role='alert'>
        <p className='text-sm font-semibold text-destructive'>
          Não foi possível verificar os combos que exigem esta embalagem.
        </p>
        <Button className='min-h-11' onClick={onRetry} type='button' variant='outline'>
          Tentar novamente
        </Button>
      </div>
    )
  }

  if (!combos) return null

  if (combos.length === 0) {
    return (
      <p className='flex items-center gap-2.5 rounded-xl border border-border-soft bg-muted/70 p-3.5 text-sm text-muted-foreground'>
        <Icon className='size-4 shrink-0' name='circle-check' />
        Nenhum combo exige esta embalagem.
      </p>
    )
  }

  return (
    <>
      <p className='flex items-center gap-2.5 text-sm font-extrabold text-warning'>
        <Icon className='size-4 shrink-0' name='triangle-alert' />
        {combos.length === 1
          ? '1 combo exige esta embalagem e será desativado:'
          : `${combos.length} combos exigem esta embalagem e serão desativados:`}
      </p>
      <ul className='grid gap-2 rounded-xl border border-border-soft bg-muted/70 p-3.5'>
        {combos.map((combo) => (
          <li
            className='flex items-center gap-2.5 text-sm font-bold'
            key={combo.discountId}
          >
            <Icon className='size-3.5 shrink-0 text-muted-foreground' name='link' />
            {combo.name}
          </li>
        ))}
      </ul>
      <p className='text-xs text-muted-foreground'>
        Para voltar a vender um combo, edite-o em Descontos e escolha outra embalagem.
      </p>
    </>
  )
}
