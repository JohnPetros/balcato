import { useQuery } from '@tanstack/react-query'
import { HTTP_STATUS_CODE } from '@balcato/core/shared/constants'

import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { ensureBillingResponse } from './ensure-billing-response'

export function fiscalEarlyAccessRequestQueryKey(establishmentId?: string) {
  return ['billing', 'fiscal-early-access-request', establishmentId] as const
}

// The request is `null` when the shop has not sent one yet.
export const useFiscalEarlyAccessRequestQuery = () => {
  const { account } = useAuthContext()
  const { billingService } = useRestContext()
  const {
    data: fiscalEarlyAccessRequest,
    error: fiscalEarlyAccessRequestError,
    isLoading: isLoadingFiscalEarlyAccessRequest,
    refetch: refetchFiscalEarlyAccessRequest,
  } = useQuery({
    queryKey: fiscalEarlyAccessRequestQueryKey(account?.establishmentId),
    queryFn: async () => {
      const response = await billingService.getFiscalEarlyAccessRequest()
      if (response.statusCode === HTTP_STATUS_CODE.notFound) return null

      return ensureBillingResponse(response)
    },
  })

  return {
    fiscalEarlyAccessRequest,
    fiscalEarlyAccessRequestError,
    isLoadingFiscalEarlyAccessRequest,
    refetchFiscalEarlyAccessRequest,
  }
}
