import { useMemo, useState } from 'react'

import { ProductUnit } from '@balcato/core/mrp/domain/structures'
import type {
  Cart,
  CartLineInput,
  OrderPaymentMethod,
  SalesCatalogProduct,
} from '@balcato/core/pdv/domain/structures'
import type { SalesChannel } from '@balcato/core/pdv/domain/entities'

export type NewSaleCartProps = {
  canRegister: boolean
  channels: readonly SalesChannel[]
  isPreviewPending: boolean
  lineInputs: readonly CartLineInput[]
  products: readonly SalesCatalogProduct[]
  previewCart?: Cart
  previewError?: string
  paymentMethod?: OrderPaymentMethod
  selectedChannelId?: string
  onChannelChange: (channelId: string | undefined) => void
  onClear: () => void
  onPaymentMethodChange: (paymentMethod: OrderPaymentMethod) => void
  onEditLine: (
    line: CartLineInput,
    product: SalesCatalogProduct | undefined,
    lineIndex: number,
  ) => void
  onQuantityChange: (lineIndex: number, quantity: number) => void
  onRegister: () => void
  onRemoveLine: (lineIndex: number) => void
}

type FormatQuantity = (value: number, unit: ProductUnit) => string

/** Portion lines show the size; Resale lines what each sold packaging writes off. */
export function describeCartLine(
  line: CartLineInput,
  product: SalesCatalogProduct | undefined,
  formatQuantity: FormatQuantity,
) {
  if (line.kind === 'portion') {
    return product?.sizes.find((size) => size.sizeId === line.sizeId)?.name ?? 'Porção'
  }

  const brand = product?.resaleBrands.find(
    (candidate) => candidate.brandId === line.brandId,
  )
  const packaging = (brand ?? product)?.salePackagings.find(
    (candidate) => candidate.salePackagingId === line.salePackagingId,
  )
  if (!packaging) return brand?.name ?? 'Revenda'

  const unit = product?.unit ?? ProductUnit.Unit
  return [
    brand?.name,
    packaging.name,
    `baixa ${formatQuantity(packaging.quantity, unit)} cada`,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Tells whether a priced line still describes the line shown in the cart. */
export function isPricedLineForInput(
  pricedLine: Cart['lines'][number],
  line: CartLineInput,
) {
  return (
    pricedLine.productId === line.productId &&
    pricedLine.kind === line.kind &&
    pricedLine.sizeId === line.sizeId &&
    pricedLine.brandId === line.brandId &&
    pricedLine.salePackagingId === line.salePackagingId &&
    pricedLine.accompanimentIds.length === line.accompanimentIds.length &&
    line.accompanimentIds.every((id) => pricedLine.accompanimentIds.includes(id))
  )
}

export function useNewSaleCart({
  lineInputs,
  onClear,
  onEditLine,
  onQuantityChange,
  onRegister,
  onRemoveLine,
  previewCart,
  ...props
}: NewSaleCartProps) {
  const hasPaymentMethod = Boolean(props.paymentMethod)
  const [isClearConfirmationOpen, setIsClearConfirmationOpen] = useState(false)
  const { baseSubtotal, channelAdjustment } = getCartTotals(previewCart)
  const productsById = useMemo(
    () => new Map(props.products.map((product) => [product.productId, product])),
    [props.products],
  )

  function handleOpenClearConfirmation() {
    if (lineInputs.length > 0) setIsClearConfirmationOpen(true)
  }

  function handleClearConfirmationChange(open: boolean) {
    setIsClearConfirmationOpen(open)
  }

  function handleConfirmClear() {
    onClear()
    setIsClearConfirmationOpen(false)
  }

  function handleEditLine(line: CartLineInput, lineIndex: number) {
    onEditLine(line, productsById.get(line.productId), lineIndex)
  }

  function handleRemoveLine(lineIndex: number) {
    onRemoveLine(lineIndex)
  }

  function handleQuantityChange(lineIndex: number, quantity: number) {
    onQuantityChange(lineIndex, quantity)
  }

  function handleRegister() {
    if (props.canRegister && hasPaymentMethod) onRegister()
  }

  return {
    baseSubtotal,
    channelAdjustment,
    handleClearConfirmationChange,
    handleConfirmClear,
    handleEditLine,
    handleOpenClearConfirmation,
    handleQuantityChange,
    handleRegister,
    handleRemoveLine,
    isClearConfirmationOpen,
    isRegisterDisabled: !props.canRegister || props.isPreviewPending || !hasPaymentMethod,
    lineInputs,
    previewCart,
    productsById,
    shouldShowPaymentMethodReason: !hasPaymentMethod,
  }
}

function getCartTotals(previewCart: Cart | undefined) {
  const baseSubtotalCents = (previewCart?.lines ?? []).reduce(
    (total, line) => total + Math.round(line.baseUnitPrice * 100) * line.quantity,
    0,
  )
  const channelAdjustment = previewCart
    ? (Math.round(previewCart.subtotal * 100) - baseSubtotalCents) / 100
    : 0

  return { baseSubtotal: baseSubtotalCents / 100, channelAdjustment }
}
