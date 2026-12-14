import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { UserDetails, UserProfile } from '@balcato/core/identity/domain/structures'

import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { useActionUtils } from './action-utils'
import { identityQueryKeys } from './identity-query-keys'

export type InviteUserInput = { name: string; email: string; profile: UserProfile }

export const useInviteUserAction = () => {
  const { identityService } = useRestContext()
  const queryClient = useQueryClient()
  const { ensureSuccessfulResponse, toActionError } = useActionUtils()
  const mutation = useMutation({
    mutationFn: async (input: InviteUserInput): Promise<UserDetails> => {
      try {
        return ensureSuccessfulResponse(await identityService.inviteUser(input))
      } catch (error) {
        throw toActionError(error, 'Não foi possível convidar o usuário')
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: identityQueryKeys.usersRoot() })
    },
  })

  return {
    error: mutation.error,
    isPending: mutation.isPending,
    inviteUser: mutation.mutateAsync,
  }
}
