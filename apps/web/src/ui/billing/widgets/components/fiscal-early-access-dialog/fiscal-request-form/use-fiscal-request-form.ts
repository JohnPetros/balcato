// Stable across renders, so it runs only when the failure appears.
function revealFailure(element: HTMLDivElement | null) {
  element?.scrollIntoView?.({ block: 'nearest' })
}

export function useFiscalRequestForm() {
  return { revealFailure }
}
