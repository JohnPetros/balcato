import type { PostalCodeAddress } from '@balcato/core/billing/domain/structures'
import { postalCodeLookupResponseSchema } from '@balcato/validation'

export const postalCodeAddressMapper = (
  value: unknown,
): PostalCodeAddress | undefined => {
  const result = postalCodeLookupResponseSchema.safeParse(value)

  if (!result.success || result.data.erro) return undefined

  const { logradouro, bairro, localidade, uf } = result.data

  if (!uf || !localidade) return undefined

  return {
    street: logradouro ?? '',
    neighborhood: bairro ?? '',
    city: localidade,
    state: uf,
  }
}
