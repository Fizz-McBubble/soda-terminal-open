import type { ReactNode } from 'react'
import { useDelayedFeedback } from './useDelayedFeedback'

export function DelayedLoadingFeedback({
  children,
  delayMs,
}: {
  children: ReactNode
  delayMs?: number
}) {
  return useDelayedFeedback(delayMs) ? children : null
}
