export const SINGLE_UNIT_PACKAGING_NAME = 'Unidade'

/** One `Unidade` of quantity 1 is shown to the user as the product's single price. */
export function isSingleUnitPackaging(name: string, quantity: number | string) {
  return name === SINGLE_UNIT_PACKAGING_NAME && String(quantity).trim() === '1'
}

export function isSinglePriceDraftList(
  salePackagings: readonly { name: string; quantity: number | string }[],
) {
  const [first, ...others] = salePackagings
  return (
    first !== undefined &&
    others.length === 0 &&
    isSingleUnitPackaging(first.name, first.quantity)
  )
}
