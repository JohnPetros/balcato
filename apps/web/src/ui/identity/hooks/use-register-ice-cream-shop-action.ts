import { useState } from 'react'

import type {
  IceCreamShopOnboardingInput,
  IceCreamShopOnboardingRegistration,
} from '@balcato/core/identity/domain/structures'

import { IdentityService } from '@/rest/services/identity-service'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { useActionUtils } from './action-utils'

export const useRegisterIceCreamShopAction = () => {
  // IdentityService sends credentials with the cookie-backed REST client.
  const { restClient } = useRestContext()
  const identityService = IdentityService(restClient)
  const { ensureSuccessfulResponse, toActionError } = useActionUtils()
  const [error, setError] = useState<Error | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function registerIceCreamShop(
    input: IceCreamShopOnboardingInput,
  ): Promise<IceCreamShopOnboardingRegistration> {
    setError(null)
    setIsPending(true)

    try {
      return ensureSuccessfulResponse(await identityService.registerIceCreamShop(input))
    } catch (nextError) {
      const actionError = toActionError(nextError, 'Falha ao concluir o cadastro')
      setError(actionError)
      throw actionError
    } finally {
      setIsPending(false)
    }
  }

  return { error, isPending, registerIceCreamShop }
}
