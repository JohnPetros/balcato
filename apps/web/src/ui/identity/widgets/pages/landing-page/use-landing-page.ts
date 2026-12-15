import { useState } from 'react'

export function useLandingPage() {
  const [isEntranceComplete, setIsEntranceComplete] = useState(false)

  function handleEntranceComplete() {
    setIsEntranceComplete(true)
  }

  return { isEntranceComplete, handleEntranceComplete }
}
