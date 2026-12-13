import { useEffect, useState } from 'react'

export function useDelayedFeedback(delayMs = 1200) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(true), delayMs)
    return () => window.clearTimeout(timeout)
  }, [delayMs])
  return visible
}
