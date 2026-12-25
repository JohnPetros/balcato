import { useQuery } from '@tanstack/react-query'

import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { mrpQueryKeys } from './mrp-query-keys'

export const useSalePackagingRemovalImpactQuery = (
  productId: string,
  salePackagingId: string,
) => {
  const { mrpService } = useRestContext()

  const query = useQuery({
    // Kept outside the pricing key so that the invalidation after a removal does not
    // refetch the impact of the packaging that no longer exists.
    queryKey: [
      ...mrpQueryKeys.products(),
      productId,
      'sale-packaging-removal-impact',
      salePackagingId,
    ],
    queryFn: async () => {
      const response = await mrpService.getSalePackagingRemovalImpact(
        productId,
        salePackagingId,
      )
      if (response.isFailure) response.throwError()
      return response.body
    },
    gcTime: 0,
    retry: false,
  })

  return {
    removalImpact: query.data,
    removalImpactError: query.error,
    isLoadingRemovalImpact: query.isFetching,
    retryRemovalImpact: query.refetch,
  }
}
