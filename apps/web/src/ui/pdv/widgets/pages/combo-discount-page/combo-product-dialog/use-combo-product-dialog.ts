import { useEffect, useState } from 'react'

import { ProductStockControl, ProductUnit } from '@balcato/core/mrp/domain/structures'
import {
  SalesCatalogAvailability,
  type ComboComponentDetails,
  type DiscountComponent,
  type SaleItemKind,
  type SalesCatalogBrand,
  type SalesCatalogListItem,
  type SalesCatalogProduct,
  type SalesCatalogSalePackaging,
  type SalesCatalogSize,
} from '@balcato/core/pdv/domain/structures'

import { useComboProductsQuery } from '@/ui/pdv/hooks/use-combo-products-query'
import { useEffectiveSearch } from '@/ui/pdv/hooks/use-effective-search'
import { getEffectiveAvailability } from '@/ui/pdv/utils/get-effective-availability'
import type { UnavailableSalesCatalogAvailability } from '@/ui/pdv/widgets/components/sales-catalog-availability-pill'
import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { useFormatQuantity } from '@/ui/shared/hooks/use-format-quantity'

import type { ComboOption } from './combo-option-group'

export type ComboProductDetails = ComboComponentDetails

export type ComboProductDialogProps = {
  existingProductIds: string[]
  onAdd: (details: ComboProductDetails) => void
  onOpenChange: (open: boolean) => void
  open: boolean
}

export type ComboProductRow = {
  product: SalesCatalogListItem
  unavailableReason?: UnavailableSalesCatalogAvailability
  availabilityPillId: string
}

function createProductRow(product: SalesCatalogListItem): ComboProductRow {
  const availability = getEffectiveAvailability(product)

  return {
    product,
    unavailableReason:
      availability === SalesCatalogAvailability.Available ? undefined : availability,
    availabilityPillId: `combo-product-availability-${product.productId}`,
  }
}

const roundCents = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100

function hasActivePackaging(brand: SalesCatalogBrand) {
  return brand.salePackagings.some((packaging) => packaging.isActive)
}

/** Inactive brands and packagings are not offered; neither are brands left empty. */
function findOfferedBrands(product: SalesCatalogProduct | undefined) {
  if (product?.stockControl !== ProductStockControl.ByBrand) return []

  return product.resaleBrands.filter(
    (brand) => brand.isActive && hasActivePackaging(brand),
  )
}

/** A brand is never chosen for the Manager; a packaging is, when it is the only one. */
function resolveResaleSelection(
  selectedProduct: SalesCatalogProduct | undefined,
  { brandId, salePackagingId }: ResaleChoice,
) {
  const product = selectedProduct?.kind === 'resale' ? selectedProduct : undefined
  const brands = findOfferedBrands(product)
  const brand = brands.find((candidate) => candidate.brandId === brandId)
  const source = product?.stockControl === ProductStockControl.ByBrand ? brand : product
  const packagings =
    source?.salePackagings.filter((candidate) => candidate.isActive) ?? []
  const packaging =
    packagings.find((candidate) => candidate.salePackagingId === salePackagingId) ??
    (packagings.length === 1 ? packagings[0] : undefined)

  return { brand, brands, packaging, packagings }
}

type ResaleSelection = ReturnType<typeof resolveResaleSelection>

type ResaleChoice = {
  brandId?: string
  salePackagingId?: string
}

function createBrandOption(brand: SalesCatalogBrand): ComboOption {
  const count = brand.salePackagings.filter((packaging) => packaging.isActive).length

  return {
    value: brand.brandId,
    name: brand.name,
    detail: `${count} ${count === 1 ? 'embalagem' : 'embalagens'}`,
  }
}

/** The chosen accompaniments, the price and whether the component can be added. */
function priceConfiguration(
  product: SalesCatalogProduct | undefined,
  size: SalesCatalogSize | undefined,
  accompanimentIds: readonly string[],
  packaging: SalesCatalogSalePackaging | undefined,
  quantity: number,
) {
  const activeAccompaniments =
    size?.accompaniments.filter(
      (accompaniment) =>
        accompaniment.isActive &&
        accompanimentIds.includes(accompaniment.accompanimentId),
    ) ?? []
  const isPortion = product?.kind === 'portion'
  const unitPrice = isPortion
    ? roundCents(
        (size?.basePrice ?? 0) +
          activeAccompaniments.reduce((total, item) => total + item.basePrice, 0),
      )
    : (packaging?.basePrice ?? 0)
  const isConfigured = isPortion ? Boolean(size?.isActive) : Boolean(packaging)

  return {
    activeAccompaniments,
    isValidConfiguration: quantity > 0 && isConfigured,
    subtotal: roundCents(unitPrice * quantity),
    unitPrice,
  }
}

type Configuration = {
  product: SalesCatalogProduct
  quantity: number
  sizeId: string | undefined
  accompanimentIds: string[]
  resale: ResaleSelection
}

/** `Marca · Embalagem`, or the packaging name alone for Single stock. */
function describeResale({ brand, packaging }: ResaleSelection) {
  return [brand?.name, packaging?.name].filter(Boolean).join(' · ')
}

/** What the Marca and Embalagem groups and the selected row show. */
function createResaleView(
  selection: ResaleSelection,
  unit: ProductUnit,
  formatCurrency: ReturnType<typeof useFormatCurrency>,
  formatQuantity: ReturnType<typeof useFormatQuantity>,
) {
  const name = describeResale(selection)
  const packagingOptions: ComboOption[] = selection.packagings.map((packaging) => ({
    value: packaging.salePackagingId,
    name: packaging.name,
    detail: `${formatQuantity(packaging.quantity, unit)} · ${formatCurrency(packaging.basePrice)}`,
  }))

  return {
    brandId: selection.brand?.brandId,
    brandOptions: selection.brands.map(createBrandOption),
    salePackagingId: selection.packaging?.salePackagingId,
    packagingOptions,
    resaleRowDescription: name ? `Revenda · ${name}` : undefined,
  }
}

function createComponent({
  accompanimentIds,
  product,
  quantity,
  resale,
  sizeId,
}: Configuration): DiscountComponent {
  if (product.kind === 'portion')
    return {
      accompanimentIds,
      kind: 'portion',
      productId: product.productId,
      quantity,
      sizeId: sizeId as string,
    }

  return {
    ...(resale.brand ? { brandId: resale.brand.brandId } : {}),
    kind: 'resale',
    productId: product.productId,
    quantity,
    salePackagingId: resale.packaging?.salePackagingId,
  }
}

export function useComboProductDialog({
  existingProductIds,
  onAdd,
  onOpenChange,
  open,
}: ComboProductDialogProps) {
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<SaleItemKind | undefined>()
  const [selectedProduct, setSelectedProduct] = useState<SalesCatalogProduct>()
  const [sizeId, setSizeId] = useState<string>()
  const [resaleChoice, setResaleChoice] = useState<ResaleChoice>({})
  const [accompanimentIds, setAccompanimentIds] = useState<string[]>([])
  const [quantity, setQuantity] = useState(1)
  const [configurationError, setConfigurationError] = useState<string | null>(null)
  const effectiveSearch = useEffectiveSearch(search)
  const formatCurrency = useFormatCurrency()
  const formatQuantity = useFormatQuantity()
  const {
    catalogError,
    catalogPage,
    isCatalogError,
    isLoadingCatalog,
    isRefreshingCatalog,
  } = useComboProductsQuery(effectiveSearch, kind, open)

  useEffect(() => {
    if (!open) return
    setSearch('')
    setKind(undefined)
    setSelectedProduct(undefined)
    setSizeId(undefined)
    setResaleChoice({})
    setAccompanimentIds([])
    setQuantity(1)
    setConfigurationError(null)
  }, [open])

  const productRows = (catalogPage?.items ?? [])
    .filter(
      (product) => product.isActive && !existingProductIds.includes(product.productId),
    )
    .map(createProductRow)
  const selectedSize = selectedProduct?.sizes.find((size) => size.sizeId === sizeId)
  const resale = resolveResaleSelection(selectedProduct, resaleChoice)
  const { activeAccompaniments, isValidConfiguration, subtotal, unitPrice } =
    priceConfiguration(
      selectedProduct,
      selectedSize,
      accompanimentIds,
      resale.packaging,
      quantity,
    )
  const resaleView = createResaleView(
    resale,
    selectedProduct?.unit ?? ProductUnit.Unit,
    formatCurrency,
    formatQuantity,
  )

  function handleSelectProduct(product: SalesCatalogListItem) {
    if (getEffectiveAvailability(product) !== SalesCatalogAvailability.Available) return
    setSelectedProduct(product)
    setSizeId(
      product.kind === 'portion'
        ? product.sizes.find((size) => size.isActive)?.sizeId
        : undefined,
    )
    setResaleChoice({})
    setAccompanimentIds([])
    setQuantity(1)
    setConfigurationError(null)
  }

  function handleFilterChange(nextKind: SaleItemKind | undefined) {
    setKind(nextKind)
  }

  function handleSearchChange(value: string) {
    setSearch(value)
  }

  function handleSelectBrand(brandId: string) {
    setResaleChoice((current) => (current.brandId === brandId ? current : { brandId }))
  }

  function handleSelectPackaging(salePackagingId: string) {
    setResaleChoice((current) => ({ ...current, salePackagingId }))
  }

  function handleSelectSize(nextSizeId: string) {
    setSizeId(nextSizeId)
  }

  function toggleAccompaniment(accompanimentId: string) {
    setAccompanimentIds((currentIds) =>
      currentIds.includes(accompanimentId)
        ? currentIds.filter((id) => id !== accompanimentId)
        : [...currentIds, accompanimentId],
    )
  }

  function handleDecreaseQuantity() {
    setQuantity((currentQuantity) => Math.max(1, currentQuantity - 1))
  }

  function handleIncreaseQuantity() {
    setQuantity((currentQuantity) => currentQuantity + 1)
  }

  function handleAdd() {
    if (!selectedProduct || !isValidConfiguration) {
      setConfigurationError('Selecione uma configuração válida para adicionar o produto.')
      return
    }

    const component = createComponent({
      accompanimentIds,
      product: selectedProduct,
      quantity,
      resale,
      sizeId,
    })
    onAdd({
      accompanimentNames: activeAccompaniments.map((item) => item.name),
      component,
      configurationName:
        selectedProduct.kind === 'portion'
          ? (selectedSize?.name ?? 'Porção')
          : describeResale(resale),
      productName: selectedProduct.name,
      subtotal,
      unitPrice,
      validity: 'valid',
    })
  }

  return {
    accompanimentIds,
    catalogError,
    configurationError,
    isCatalogError,
    isLoadingCatalog,
    isRefreshingCatalog,
    isValidConfiguration,
    kind,
    productRows,
    quantity,
    search,
    selectedProduct,
    selectedSize,
    ...resaleView,
    unitPrice,
    handleFilterChange,
    handleSearchChange,
    handleSelectBrand,
    handleSelectPackaging,
    handleSelectSize,
    subtotal,
    toggleAccompaniment,
    handleAdd,
    handleDecreaseQuantity,
    handleOpenChange: onOpenChange,
    handleIncreaseQuantity,
    handleSelectProduct,
  }
}
