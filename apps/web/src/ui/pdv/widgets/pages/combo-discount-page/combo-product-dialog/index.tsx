import { CATEGORY_SOFT_CLASSES } from '@/constants/product-category-colors'
import { CATEGORY_ICONS } from '@/constants/product-category-icons'
import { Badge } from '@/ui/shadcn/badge'
import { Button } from '@/ui/shadcn/button'
import { Checkbox } from '@/ui/shadcn/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/shadcn/dialog'
import { Icon } from '@/ui/shared/widgets/components/icon'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { cn } from '@/ui/shared/lib/utils'

import { ComboOptionGroup } from './combo-option-group'
import { ComboProductRowItem } from './combo-product-row'
import { ComboProductSearch } from './combo-product-search'
import { ComboQuantitySummary } from './combo-quantity-summary'
import {
  useComboProductDialog,
  type ComboProductDialogProps,
} from './use-combo-product-dialog'

export type { ComboProductDetails } from './use-combo-product-dialog'
export type { ComboProductDialogProps }

export const ComboProductDialog = (props: ComboProductDialogProps) => {
  const {
    accompanimentIds,
    brandId,
    brandOptions,
    catalogError,
    configurationError,
    handleAdd,
    handleDecreaseQuantity,
    handleFilterChange,
    handleIncreaseQuantity,
    handleOpenChange,
    handleSearchChange,
    handleSelectBrand,
    handleSelectPackaging,
    handleSelectProduct,
    handleSelectSize,
    isCatalogError,
    isLoadingCatalog,
    isRefreshingCatalog,
    isValidConfiguration,
    kind,
    packagingOptions,
    productRows,
    quantity,
    resaleRowDescription,
    salePackagingId,
    search,
    selectedProduct,
    selectedSize,
    subtotal,
    toggleAccompaniment,
    unitPrice,
  } = useComboProductDialog(props)
  const formatCurrency = useFormatCurrency()

  return (
    <Dialog onOpenChange={handleOpenChange} open={props.open}>
      <DialogContent className='max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-[900px]'>
        <DialogHeader className='flex-row items-start gap-3 border-b border-border-soft p-6 pr-14'>
          <span className='grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-primary'>
            <Icon name='package' className='size-5' />
          </span>
          <div className='min-w-0 space-y-1'>
            <DialogTitle className='text-xl'>Adicionar produto</DialogTitle>
            <DialogDescription>
              Escolha o produto e configure a composição do Combo.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className='grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(260px,0.8fr)_minmax(300px,1.2fr)]'>
          <section aria-label='Produtos disponíveis' className='min-w-0 space-y-3'>
            <ComboProductSearch
              isLoading={isLoadingCatalog}
              isRefreshing={isRefreshingCatalog}
              kind={kind}
              onFilterChange={handleFilterChange}
              onSearchChange={handleSearchChange}
              search={search}
            />
            <div className='max-h-[360px] space-y-2 overflow-y-auto pr-1'>
              {isCatalogError ? (
                <p className='p-4 text-sm text-destructive' role='alert'>
                  {catalogError instanceof Error
                    ? catalogError.message
                    : 'Não foi possível carregar os produtos.'}
                </p>
              ) : null}
              {!isLoadingCatalog && !isCatalogError && productRows.length === 0 ? (
                <p className='p-4 text-sm text-muted-foreground'>
                  Nenhum produto disponível.
                </p>
              ) : null}
              {productRows.map((row) => {
                const isSelected = selectedProduct?.productId === row.product.productId

                return (
                  <ComboProductRowItem
                    description={isSelected ? resaleRowDescription : undefined}
                    isSelected={isSelected}
                    key={row.product.productId}
                    onSelectProduct={handleSelectProduct}
                    row={row}
                  />
                )
              })}
            </div>
          </section>

          <section aria-label='Configuração do produto' className='min-w-0'>
            {!selectedProduct ? (
              <div className='grid min-h-[260px] place-items-center rounded-xl border border-border-soft bg-muted/30 p-4 text-center text-sm text-muted-foreground'>
                <div>
                  <Icon name='package' className='mx-auto mb-3 size-8 text-primary' />
                  <p>Selecione um produto para configurar.</p>
                </div>
              </div>
            ) : (
              <div className='space-y-4'>
                <div className='flex items-center gap-3 rounded-xl border border-border-soft bg-muted px-3.5 py-3'>
                  <span
                    className={cn(
                      'grid size-10 shrink-0 place-items-center rounded-[10px]',
                      CATEGORY_SOFT_CLASSES[selectedProduct.kind],
                    )}
                  >
                    <Icon
                      name={CATEGORY_ICONS[selectedProduct.kind]}
                      className='size-5'
                    />
                  </span>
                  <div className='flex min-w-0 flex-col items-start gap-1'>
                    <h3 className='text-sm font-extrabold break-words'>
                      {selectedProduct.name}
                    </h3>
                    <Badge className={CATEGORY_SOFT_CLASSES[selectedProduct.kind]}>
                      {selectedProduct.kind === 'portion' ? 'Porção' : 'Revenda'}
                    </Badge>
                  </div>
                </div>
                {selectedProduct.kind === 'portion' ? (
                  <div className='space-y-4'>
                    <fieldset className='space-y-2'>
                      <legend className='text-sm font-extrabold'>Tamanho</legend>
                      <div className='grid gap-2 sm:grid-cols-2'>
                        {selectedProduct.sizes
                          .filter((size) => size.isActive)
                          .map((size) => (
                            <button
                              aria-pressed={selectedSize?.sizeId === size.sizeId}
                              className='rounded-lg border p-3 text-left text-sm hover:bg-background aria-pressed:border-primary aria-pressed:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40'
                              key={size.sizeId}
                              onClick={() => handleSelectSize(size.sizeId)}
                              type='button'
                            >
                              <span className='block font-bold'>{size.name}</span>
                              <span className='text-muted-foreground'>
                                {formatCurrency(size.basePrice)}
                              </span>
                            </button>
                          ))}
                      </div>
                    </fieldset>
                    {selectedSize?.accompaniments.some((item) => item.isActive) ? (
                      <fieldset className='space-y-2'>
                        <legend className='text-sm font-extrabold'>
                          Acompanhamentos
                        </legend>
                        <div className='grid gap-2'>
                          {selectedSize.accompaniments
                            .filter((item) => item.isActive)
                            .map((item) => (
                              <label
                                className='flex items-center gap-3 rounded-lg border bg-background p-3 text-sm'
                                htmlFor={`combo-accompaniment-${item.accompanimentId}`}
                                key={item.accompanimentId}
                              >
                                <Checkbox
                                  checked={accompanimentIds.includes(
                                    item.accompanimentId,
                                  )}
                                  onCheckedChange={() =>
                                    toggleAccompaniment(item.accompanimentId)
                                  }
                                  id={`combo-accompaniment-${item.accompanimentId}`}
                                />
                                <span className='flex-1'>{item.name}</span>
                                <span className='text-muted-foreground'>
                                  {formatCurrency(item.basePrice)}
                                </span>
                              </label>
                            ))}
                        </div>
                      </fieldset>
                    ) : null}
                  </div>
                ) : (
                  <>
                    {brandOptions.length > 0 ? (
                      <ComboOptionGroup
                        id='combo-brand'
                        onValueChange={handleSelectBrand}
                        options={brandOptions}
                        title='Marca'
                        value={brandId}
                      />
                    ) : null}
                    {packagingOptions.length > 0 ? (
                      <ComboOptionGroup
                        hint='O combo exige exatamente esta embalagem.'
                        id='combo-packaging'
                        onValueChange={handleSelectPackaging}
                        options={packagingOptions}
                        title='Embalagem'
                        value={salePackagingId}
                      />
                    ) : null}
                  </>
                )}
                <ComboQuantitySummary
                  onDecrease={handleDecreaseQuantity}
                  onIncrease={handleIncreaseQuantity}
                  quantity={quantity}
                  subtotalLabel={formatCurrency(subtotal)}
                  unitPriceLabel={formatCurrency(unitPrice)}
                />
                {configurationError ? (
                  <p className='text-sm font-semibold text-destructive' role='alert'>
                    {configurationError}
                  </p>
                ) : null}
              </div>
            )}
          </section>
        </div>
        <DialogFooter className='border-t border-border-soft bg-muted/30 p-5 sm:p-6'>
          <Button onClick={() => handleOpenChange(false)} type='button' variant='outline'>
            Cancelar
          </Button>
          <Button disabled={!isValidConfiguration} onClick={handleAdd} type='button'>
            <Icon name='plus' />
            Adicionar ao combo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
