import { useState } from 'react'

import type { PendingIceCreamShopOnboarding } from '@balcato/core/identity/domain/structures'

import { IdentityService } from '@/rest/services/identity-service'
import { useRestContext } from '@/ui/shared/hooks/use-rest-context'

import { useActionUtils } from './action-utils'

type CorrectEmailInput = {
  continuationToken: string
  email: string
  password: string
}

export const useCorrectIceCreamShopOnboardingEmailAction = () => {
  const { restClient } = useRestContext()
  const identityService = IdentityService(restClient)
  const { ensureSuccessfulResponse, toActionError } = useActionUtils()
  const [error, setError] = useState<Error | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function correctIceCreamShopOnboardingEmail(
    input: CorrectEmailInput,
  ): Promise<PendingIceCreamShopOnboarding> {
    setError(null)
    setIsPending(true)

    try {
      return ensureSuccessfulResponse(
        await identityService.correctIceCreamShopOnboardingEmail(input),
      )
    } catch (nextError) {
      const actionError = toActionError(nextError, 'Não foi possível corrigir o e-mail')
      setError(actionError)
      throw actionError
    } finally {
      setIsPending(false)
    }
  }

  return { error, isPending, correctIceCreamShopOnboardingEmail }
}

export type { CorrectEmailInput }
