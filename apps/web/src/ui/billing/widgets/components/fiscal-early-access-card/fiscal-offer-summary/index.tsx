import { FISCAL_EARLY_ACCESS_CARD_COPY as COPY } from '@/ui/billing/constants/billing-copy'
import { Badge } from '@/ui/shadcn/badge'
import { Icon } from '@/ui/shared/widgets/components/icon'

export type FiscalOfferSummaryProps = {
  facts: string
  plannedPrice: string
  isSent: boolean
}

export const FiscalOfferSummary = ({
  facts,
  isSent,
  plannedPrice,
}: FiscalOfferSummaryProps) => {
  return (
    <>
      <span className='grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-primary'>
        <Icon className='size-[22px]' name='receipt-text' />
      </span>
      <div className='flex min-w-0 flex-1 basis-[calc(100%-62px)] flex-col gap-1 @3xl:basis-0'>
        <div className='flex flex-wrap items-center gap-2.5'>
          <h2 className='text-lg leading-[1.3] font-bold text-foreground'>
            {COPY.title}
          </h2>
          {isSent ? null : (
            <Badge className='gap-[5px] bg-info-soft px-[9px] font-bold text-info'>
              <Icon className='size-3' name='clock' />
              {COPY.badgeLabel}
            </Badge>
          )}
        </div>
        <p className='text-[13px] leading-[1.45] font-medium text-muted-foreground'>
          {COPY.description}
        </p>
        <p className='text-xs leading-[1.4] font-semibold text-muted-foreground'>
          {facts}
        </p>
      </div>
      <p className='flex w-full items-baseline justify-between gap-2 border-t border-border-soft pt-3 @3xl:w-auto @3xl:shrink-0 @3xl:flex-col @3xl:items-end @3xl:gap-0.5 @3xl:border-t-0 @3xl:px-2 @3xl:pt-0'>
        <span className='text-xs font-semibold text-muted-foreground'>
          {COPY.priceLabel}
        </span>
        <span className='text-lg font-bold whitespace-nowrap text-foreground tabular-nums'>
          {plannedPrice}
          <span className='ml-[3px] text-xs font-semibold text-muted-foreground'>
            {COPY.priceSuffix}
          </span>
        </span>
      </p>
    </>
  )
}
