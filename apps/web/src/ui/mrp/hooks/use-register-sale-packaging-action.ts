import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { SalePackagingInput } from '@balcato/core/mrp/domain/structures'

import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { mrpQueryKeys } from './mrp-query-keys'

export const useRegisterSalePackagingAction = (productId: string) => {
  const { mrpService } = useRestContext()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: async ({
      brandId,
      input,
    }: {
      brandId?: string
      input: SalePackagingInput
    }) => {
      const response = await mrpService.registerSalePackaging(productId, input, brandId)
      if (response.isFailure) response.throwError()
      return response.body
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: mrpQueryKeys.productPricing(productId),
      })
    },
  })

  return {
    error: mutation.error,
    isPending: mutation.isPending,
    registerSalePackaging: mutation.mutateAsync,
  }
}
