import { useHydrated, useMatches } from '@tanstack/react-router'

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Sends the page content in the server HTML instead of waiting for hydration. */
    isServerRendered?: boolean
  }
}

export function useRootBody() {
  const isHydrated = useHydrated()
  const isServerRendered = useMatches({
    select: (matches) => matches.some(({ staticData }) => staticData.isServerRendered),
  })

  return { isContentVisible: isHydrated || isServerRendered }
}
