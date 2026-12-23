import { useEffect, useState } from 'react'

import { ProductStockControl, ProductUnit } from '@balcato/core/mrp/domain/structures'
import type {
  CartLineInput,
  SalesCatalogBrand,
  SalesCatalogProduct,
  SalesCatalogSalePackaging,
} from '@balcato/core/pdv/domain/structures'
import type { SalesChannel } from '@balcato/core/pdv/domain/entities'

import { useFormatCurrency } from '@/ui/shared/hooks/use-format-currency'
import { useFormatPercentage } from '@/ui/shared/hooks/use-format-percentage'
import { useFormatQuantity } from '@/ui/shared/hooks/use-format-quantity'

import type { ResaleOption } from './resale-option-group/resale-option-card'
import type { ResalePriceSummaryProps } from './resale-price-summary'

export type ResaleConfigurationDialogProps = {
  initialLine?: CartLineInput
  isOpen: boolean
  product?: SalesCatalogProduct
  salesChannel?: SalesChannel
  onOpenChange: (open: boolean) => void
  onSave: (line: CartLineInput) => void
}

type FormatQuantity = ReturnType<typeof useFormatQuantity>
type FormatCurrency = ReturnType<typeof useFormatCurrency>

/** Inactive brands and packagings are not offered; neither are brands left empty. */
function findOfferedBrands(product: SalesCatalogProduct | undefined) {
  if (product?.stockControl !== ProductStockControl.ByBrand) return []

  return product.resaleBrands.filter(
    (brand) =>
      brand.isActive && brand.salePackagings.some((packaging) => packaging.isActive),
  )
}

function isBrandAvailable(brand: SalesCatalogBrand) {
  return (
    brand.isAvailable &&
    brand.salePackagings.some((packaging) => packaging.isActive && packaging.isAvailable)
  )
}

function findPackagings(source: SalesCatalogProduct | SalesCatalogBrand | undefined) {
  const packagings =
    source?.salePackagings.filter((packaging) => packaging.isActive) ?? []
  const selectable = source?.isAvailable
    ? packagings.filter((packaging) => packaging.isAvailable)
    : []

  return { packagings, selectable }
}

/**
 * A brand is never chosen for the Operator; a packaging is, when it is the only
 * one that can be sold.
 */
function resolveSelection(
  product: SalesCatalogProduct | undefined,
  brandId: string | undefined,
  salePackagingId: string | undefined,
) {
  const isByBrand = product?.stockControl === ProductStockControl.ByBrand
  const brands = findOfferedBrands(product)
  const brand = brands.find(
    (candidate) => candidate.brandId === brandId && isBrandAvailable(candidate),
  )
  const source = isByBrand ? brand : product
  const { packagings, selectable } = findPackagings(source)
  const soleSelectable = selectable.length === 1 ? selectable[0] : undefined
  const packaging =
    selectable.find((candidate) => candidate.salePackagingId === salePackagingId) ??
    soleSelectable

  return {
    balance: source?.availableQuantity,
    brand,
    brands,
    isAvailable: isByBrand ? brands.some(isBrandAvailable) : selectable.length > 0,
    isByBrand,
    packaging,
    packagings,
    selectable,
    soleSelectable,
    unit: product?.unit ?? ProductUnit.Unit,
  }
}

type Selection = ReturnType<typeof resolveSelection>

function pluralize(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`
}

function createBrandOption(
  brand: SalesCatalogBrand,
  unit: ProductUnit,
  formatQuantity: FormatQuantity,
): ResaleOption {
  const isAvailable = isBrandAvailable(brand)
  const activeCount = brand.salePackagings.filter((item) => item.isActive).length
  const stockLabel =
    brand.availableQuantity === undefined
      ? undefined
      : `${formatQuantity(brand.availableQuantity, unit)} em estoque`

  return {
    value: brand.brandId,
    name: brand.name,
    detail: pluralize(activeCount, 'embalagem', 'embalagens'),
    status: isAvailable ? stockLabel : 'Sem estoque',
    isDisabled: !isAvailable,
  }
}

function describePackagingStock(
  packaging: SalesCatalogSalePackaging,
  isSelectable: boolean,
  { balance, unit }: Selection,
  formatQuantity: FormatQuantity,
) {
  if (!isSelectable) {
    return balance && balance > 0
      ? `Estoque insuficiente: restam ${formatQuantity(balance, unit)}`
      : 'Sem estoque'
  }
  if (balance === undefined) return undefined

  // The tolerance keeps decimal units, such as 0.3 kg in packagings of 0.1 kg.
  const fittingCount = Math.floor(balance / packaging.quantity + 1e-9)
  return pluralize(fittingCount, 'disponível', 'disponíveis')
}

function createPackagingOptions(
  selection: Selection,
  formatCurrency: FormatCurrency,
  formatQuantity: FormatQuantity,
): ResaleOption[] {
  return selection.packagings.map((packaging) => {
    const isSelectable = selection.selectable.includes(packaging)

    return {
      value: packaging.salePackagingId,
      name: packaging.name,
      detail: `Baixa ${formatQuantity(packaging.quantity, selection.unit)} do estoque`,
      price: formatCurrency(packaging.basePrice),
      status: describePackagingStock(packaging, isSelectable, selection, formatQuantity),
      isDisabled: !isSelectable,
    }
  })
}

function describeWriteOff(
  { brand, isByBrand, packaging, unit }: Selection,
  quantity: number,
  formatQuantity: FormatQuantity,
) {
  if (!packaging) {
    return isByBrand
      ? 'A baixa aparece depois de escolher a marca e a embalagem.'
      : 'A baixa aparece depois de escolher a embalagem.'
  }

  const total = Math.round(quantity * packaging.quantity * 1000) / 1000
  const stock = brand ? `no estoque da marca ${brand.name}` : 'do estoque'

  return `${quantity} × ${packaging.name}: a baixa será de ${formatQuantity(total, unit)} ${stock}.`
}

function describeMissingChoice({ brand, isByBrand, packaging }: Selection) {
  if (packaging) return undefined

  return isByBrand && !brand
    ? 'Falta escolher a marca e a embalagem.'
    : 'Falta escolher a embalagem.'
}

function describePackagingGroup({ brand, isByBrand, packagings }: Selection) {
  const count = pluralize(packagings.length, 'embalagem', 'embalagens')
  if (!isByBrand) return `${count} · Obrigatório`

  return brand ? `${count} da ${brand.name} · Obrigatório` : 'Obrigatório'
}

export function useResaleConfigurationDialog({
  initialLine,
  isOpen,
  product,
  salesChannel,
  onOpenChange,
  onSave,
}: ResaleConfigurationDialogProps) {
  const formatCurrency = useFormatCurrency()
  const formatPercentage = useFormatPercentage()
  const formatQuantity = useFormatQuantity()
  const [brandId, setBrandId] = useState(initialLine?.brandId)
  const [salePackagingId, setSalePackagingId] = useState(initialLine?.salePackagingId)
  const [quantity, setQuantity] = useState(initialLine?.quantity ?? 1)
  const selection = resolveSelection(product, brandId, salePackagingId)
  const { brand, brands, packaging, soleSelectable } = selection

  useEffect(() => {
    if (!isOpen || !product) return
    setBrandId(initialLine?.brandId)
    setSalePackagingId(initialLine?.salePackagingId)
    setQuantity(initialLine?.quantity ?? 1)
  }, [initialLine, isOpen, product])

  function createPriceSummary(): ResalePriceSummaryProps | undefined {
    if (!packaging) return undefined

    const percentage = salesChannel?.percentage ?? 0
    const unitPrice = Math.round(packaging.basePrice * (1 + percentage / 100) * 100) / 100
    const sign = percentage > 0 ? '+' : ''

    return {
      channelLabel: salesChannel
        ? `${salesChannel.name} · ${sign}${formatPercentage(percentage)}%`
        : 'Sem canal',
      baseLabel: `Base ${formatCurrency(packaging.basePrice)}`,
      unitPriceLabel: formatCurrency(unitPrice),
      subtotalTitle: `Subtotal · ${quantity} × ${packaging.name}`,
      subtotalLabel: formatCurrency((Math.round(unitPrice * 100) * quantity) / 100),
    }
  }

  function handleBrandChange(nextBrandId: string) {
    const nextBrand = brands.find((candidate) => candidate.brandId === nextBrandId)
    if (!nextBrand || !isBrandAvailable(nextBrand) || nextBrandId === brandId) return
    setBrandId(nextBrandId)
    setSalePackagingId(undefined)
  }

  function handlePackagingChange(nextSalePackagingId: string) {
    setSalePackagingId(nextSalePackagingId)
  }

  function handleQuantityChange(nextQuantity: number) {
    setQuantity(Math.min(999, Math.max(1, Math.trunc(nextQuantity))))
  }

  function handleSubmit() {
    if (!product || !packaging) return

    onSave({
      accompanimentIds: [],
      ...(brand ? { brandId: brand.brandId } : {}),
      kind: 'resale',
      productId: product.productId,
      quantity,
      salePackagingId: packaging.salePackagingId,
    })
    onOpenChange(false)
  }

  function handleClose() {
    onOpenChange(false)
  }

  return {
    brandId: brand?.brandId,
    brandMeta: `${pluralize(brands.length, 'marca', 'marcas')} · Obrigatório`,
    brandOptions: brands.map((candidate) =>
      createBrandOption(candidate, selection.unit, formatQuantity),
    ),
    canSubmit: Boolean(packaging),
    isAvailable: selection.isAvailable,
    isByBrand: selection.isByBrand,
    missingChoiceReason: describeMissingChoice(selection),
    packagingMeta: describePackagingGroup(selection),
    packagingOptions: createPackagingOptions(selection, formatCurrency, formatQuantity),
    priceSummary: createPriceSummary(),
    quantity,
    salePackagingId: packaging?.salePackagingId,
    singleOptionNote: soleSelectable
      ? `${soleSelectable.name} é a única embalagem disponível e já está selecionada.`
      : undefined,
    writeOffNote: describeWriteOff(selection, quantity, formatQuantity),
    handleBrandChange,
    handleClose,
    handlePackagingChange,
    handleQuantityChange,
    handleSubmit,
  }
}
