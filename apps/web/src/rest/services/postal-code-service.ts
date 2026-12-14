import type { PostalCodeAddress } from '@balcato/core/billing/domain/structures'
import type { PostalCodeService as IPostalCodeService } from '@balcato/core/billing/interfaces'
import { HTTP_STATUS_CODE } from '@balcato/core/shared/constants'
import type { RestClient } from '@balcato/core/shared/interfaces'
import { RestResponse } from '@balcato/core/shared/responses/rest-response'

import { postalCodeAddressMapper } from '@/rest/mappers/billing'

export const POSTAL_CODE_LOOKUP_URL = 'https://viacep.com.br/ws'

export const PostalCodeService = (restClient: RestClient): IPostalCodeService => ({
  async findAddress(postalCode) {
    const response = await restClient.get<unknown>(`/${postalCode}/json/`)
    if (!response.isSuccessful) {
      return response as unknown as RestResponse<PostalCodeAddress>
    }

    const address = postalCodeAddressMapper(response.body)
    if (!address) {
      return new RestResponse<PostalCodeAddress>({
        statusCode: HTTP_STATUS_CODE.notFound,
        errorMessage: 'CEP não encontrado.',
      })
    }

    return new RestResponse({
      body: address,
      statusCode: response.statusCode,
      headers: response.headers,
    })
  },
})
