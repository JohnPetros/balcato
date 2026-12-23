import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { UpdateSalePackagingInput } from '@balcato/core/mrp/domain/structures'

import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { mrpQueryKeys } from './mrp-query-keys'

export const useUpdateSalePackagingAction = (productId: string) => {
  const { mrpService } = useRestContext()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: async ({
      salePackagingId,
      input,
    }: {
      salePackagingId: string
      input: UpdateSalePackagingInput
    }) => {
      const response = await mrpService.updateSalePackaging(
        productId,
        salePackagingId,
        input,
      )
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
    updateSalePackaging: mutation.mutateAsync,
  }
}
