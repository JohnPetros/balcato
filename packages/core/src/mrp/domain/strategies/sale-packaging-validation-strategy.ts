import type { SalePackagingInput } from '#mrp/domain/structures/sale-packaging-input.ts'
import type { BusinessRuleStrategy } from '#shared/domain/strategies/business-rule-strategy.ts'

const SALE_PACKAGING_NAME_MAX_LENGTH = 120
// numeric(18,3) and numeric(18,2) are bounded below 10^15 and 10^16 respectively.
const SALE_PACKAGING_QUANTITY_MAX_EXCLUSIVE = 1_000_000_000_000_000
const SALE_PACKAGING_PRICE_MAX_EXCLUSIVE = 10_000_000_000_000_000

type SalePackagingValidationResult =
  | 'valid'
  | 'invalid_name'
  | 'invalid_quantity'
  | 'invalid_price'

export const SALE_PACKAGING_VALIDATION_MESSAGES = {
  invalid_name: 'O nome da embalagem deve possuir entre 1 e 120 caracteres.',
  invalid_quantity: 'Informe uma quantidade maior que zero, com até três casas decimais.',
  invalid_price: 'O preço deve ser não negativo e possuir até duas casas decimais.',
} as const satisfies Record<Exclude<SalePackagingValidationResult, 'valid'>, string>

export class SalePackagingValidationStrategy
  implements BusinessRuleStrategy<SalePackagingInput, SalePackagingValidationResult>
{
  execute(input: SalePackagingInput): SalePackagingValidationResult {
    if (!this.hasValidName(input.name)) return 'invalid_name'
    if (!this.hasValidQuantity(input.quantity)) return 'invalid_quantity'
    if (!this.hasValidPrice(input.price)) return 'invalid_price'
    return 'valid'
  }

  private hasValidName(name: string): boolean {
    const trimmed = name.trim()
    return trimmed.length > 0 && trimmed.length <= SALE_PACKAGING_NAME_MAX_LENGTH
  }

  private hasValidQuantity(quantity: number): boolean {
    return (
      Number.isFinite(quantity) &&
      quantity > 0 &&
      quantity < SALE_PACKAGING_QUANTITY_MAX_EXCLUSIVE &&
      this.hasAtMostDecimalPlaces(quantity, 3)
    )
  }

  private hasValidPrice(price: number): boolean {
    return (
      Number.isFinite(price) &&
      price >= 0 &&
      price < SALE_PACKAGING_PRICE_MAX_EXCLUSIVE &&
      this.hasAtMostDecimalPlaces(price, 2)
    )
  }

  private hasAtMostDecimalPlaces(value: number, places: number): boolean {
    return Number(value.toFixed(places)) === value
  }
}
