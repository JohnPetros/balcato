import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { BillingService } from '@balcato/core/billing/interfaces'

import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { ensureBillingResponse } from './ensure-billing-response'
import { fiscalEarlyAccessRequestQueryKey } from './use-fiscal-early-access-request-query'

export type RequestFiscalEarlyAccessInput = Parameters<
  BillingService['requestFiscalEarlyAccess']
>[0]

export const useRequestFiscalEarlyAccessAction = () => {
  const { account } = useAuthContext()
  const { billingService } = useRestContext()
  const queryClient = useQueryClient()
  const { mutateAsync, error, isPending, reset } = useMutation({
    mutationFn: async (input: RequestFiscalEarlyAccessInput) =>
      ensureBillingResponse(await billingService.requestFiscalEarlyAccess(input)),
    onSuccess: async ({ request }) => {
      const queryKey = fiscalEarlyAccessRequestQueryKey(account?.establishmentId)
      // A check still running must not overwrite the request just sent.
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, request)
    },
  })

  return {
    requestFiscalEarlyAccess: mutateAsync,
    requestFiscalEarlyAccessError: error,
    isRequestingFiscalEarlyAccess: isPending,
    resetRequestFiscalEarlyAccess: reset,
  }
}
