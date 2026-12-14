import { useState } from 'react'

import type { AuthCredentials } from '@balcato/core/identity/domain/structures'

import { useAuthContext } from '@/ui/shared/hooks/use-auth-context'

export const useLoginAction = () => {
  // Authentication is transported by the server-issued HttpOnly session cookie.
  const { signIn } = useAuthContext()
  const [error, setError] = useState<Error | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function login(credentials: AuthCredentials) {
    setError(null)
    setIsPending(true)

    try {
      await signIn(credentials)
    } catch (nextError) {
      setError(
        nextError instanceof Error
          ? nextError
          : new Error('Não foi possível entrar na conta.'),
      )
      throw nextError
    } finally {
      setIsPending(false)
    }
  }

  return { error, isPending, login }
}
