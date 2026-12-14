import type {
  SaleItemKind,
  SalesCatalogProduct,
} from '@balcato/core/pdv/domain/structures'

import { Button } from '@/ui/shadcn/button'
import { Input } from '@/ui/shadcn/input'
import { PageRefreshStatus } from '@/ui/pdv/widgets/pages/query-refresh-status'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { Pagination } from '@/ui/shared/widgets/components/pagination'
import { cn } from '@/ui/shared/lib/utils'

import { NewSaleCatalogCard } from './new-sale-catalog-card'
import { NewSaleCatalogLoading } from './new-sale-catalog-loading'
import { useNewSaleCatalog } from './use-new-sale-catalog'

export type NewSaleCatalogProps = {
  addedProductIds: readonly string[]
  onSelectProduct: (product: SalesCatalogProduct) => void
}

const KIND_LABELS: Record<SaleItemKind | 'all', string> = {
  all: 'Todos',
  portion: 'Porções',
  resale: 'Revendas',
}

export const NewSaleCatalog = (props: NewSaleCatalogProps) => {
  const {
    catalogCards,
    catalogPage,
    countLabel,
    handleClearFilters,
    handleKindChange,
    handlePageChange,
    handleSearchChange,
    handleSelectProduct,
    isCatalogError,
    isLoadingCatalog,
    isPageLoadingCatalog,
    isRefreshingCatalog,
    kind,
    refetchCatalog,
    search,
  } = useNewSaleCatalog({
    addedProductIds: props.addedProductIds,
    onSelectProduct: props.onSelectProduct,
  })

  return (
    <section aria-labelledby='new-sale-products-title' className='min-w-0'>
      <div className='mb-4 flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h2 className='text-lg font-extrabold' id='new-sale-products-title'>
            Produtos
          </h2>
          <p className='text-sm text-muted-foreground'>{countLabel}</p>
        </div>
        <fieldset aria-label='Filtrar por tipo' className='flex gap-2'>
          {(['all', 'portion', 'resale'] as const).map((value) => (
            <Button
              aria-pressed={(kind ?? 'all') === value}
              className={cn(
                'h-9 rounded-lg px-3 text-xs sm:px-4',
                (kind ?? 'all') === value && 'shadow-tab',
              )}
              key={value}
              onClick={() => handleKindChange(value === 'all' ? undefined : value)}
              type='button'
              variant={(kind ?? 'all') === value ? 'default' : 'outline'}
            >
              {KIND_LABELS[value]}
            </Button>
          ))}
        </fieldset>
      </div>

      <label
        className='flex h-12 items-center gap-3 rounded-xl border bg-card px-4 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20'
        htmlFor='new-sale-search'
      >
        <Icon className='size-4 shrink-0 text-muted-foreground' name='search' />
        <Input
          aria-label='Buscar produto por nome'
          className='h-10 border-0 bg-transparent px-0 shadow-none focus-visible:border-transparent focus-visible:ring-0'
          data-focus-ring='delegated'
          id='new-sale-search'
          onChange={(event) => handleSearchChange(event.target.value)}
          placeholder='Buscar produto por nome'
          value={search}
        />
      </label>

      <PageRefreshStatus
        isRefreshing={isRefreshingCatalog}
        label='Atualizando produtos…'
      />

      {isLoadingCatalog && !catalogPage ? <NewSaleCatalogLoading /> : null}

      {isCatalogError ? (
        <div
          className='mt-4 grid min-h-52 place-items-center rounded-2xl border bg-card p-6 text-center'
          role='alert'
        >
          <div>
            <Icon className='mx-auto size-7 text-danger' name='triangle-alert' />
            <p className='mt-3 font-bold'>Não foi possível carregar os produtos.</p>
            <p className='mt-1 text-sm text-muted-foreground'>
              Tente novamente em alguns instantes.
            </p>
            <Button
              className='mt-4'
              onClick={() => void refetchCatalog()}
              type='button'
              variant='outline'
            >
              Tentar novamente
            </Button>
          </div>
        </div>
      ) : null}

      {catalogPage && catalogPage.items.length === 0 ? (
        <div
          className='mt-4 grid min-h-52 place-items-center rounded-2xl border bg-card p-6 text-center'
          role='status'
        >
          <div>
            <Icon className='mx-auto size-7 text-muted-foreground' name='search' />
            <p className='mt-3 font-bold'>Nenhum produto encontrado.</p>
            <p className='mt-1 text-sm text-muted-foreground'>
              Ajuste a busca ou o tipo selecionado.
            </p>
            <Button
              className='mt-4'
              onClick={handleClearFilters}
              type='button'
              variant='outline'
            >
              Limpar filtros
            </Button>
          </div>
        </div>
      ) : null}

      {catalogPage && catalogPage.items.length > 0 ? (
        <>
          <div className='mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3'>
            {catalogCards.map((card) => (
              <NewSaleCatalogCard
                card={card}
                key={card.product.productId}
                onSelectProduct={handleSelectProduct}
              />
            ))}
          </div>
          <Pagination
            className='mt-4 rounded-xl border'
            currentPage={catalogPage.page}
            isLoading={isPageLoadingCatalog}
            itemLabel='produtos'
            onPageChange={handlePageChange}
            pageSize={catalogPage.pageSize}
            totalItems={catalogPage.total}
          />
        </>
      ) : null}
    </section>
  )
}
