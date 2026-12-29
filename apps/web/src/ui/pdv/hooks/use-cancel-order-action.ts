import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'

import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { orderQueryKeys } from './order-query-keys'

export const useCancelOrderAction = () => {
  const queryClient = useQueryClient()
  const { account } = useAuthContext()
  const { pdvService } = useRestContext()
  const failureStatusCodeRef = useRef<number | undefined>(undefined)
  const mutation = useMutation({
    mutationFn: async ({ orderId, ...input }: CancelOrderVariables) => {
      failureStatusCodeRef.current = undefined
      const response = await pdvService.cancelOrder(orderId, input)
      if (response.isFailure) {
        failureStatusCodeRef.current = response.statusCode
        response.throwError()
      }
      return response.body
    },
    onSuccess: (_order, variables) => {
      void queryClient.invalidateQueries({ queryKey: orderQueryKeys.all })
      void queryClient.invalidateQueries({
        queryKey: orderQueryKeys.detail(
          account?.establishmentId ?? '',
          variables.orderId,
        ),
      })
    },
  })

  return {
    cancelOrder: mutation.mutateAsync,
    cancelOrderError: mutation.error,
    failureStatusCodeRef,
    isCancelingOrder: mutation.isPending,
  }
}

type CancelOrderVariables = {
  orderId: string
} & Parameters<ReturnType<typeof useRestContext>['pdvService']['cancelOrder']>[1]
