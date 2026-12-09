import { useEffect, useState, type ReactNode } from 'react'

export function DelayedLoadingFeedback({
  children,
  delayMs = 1200,
}: {
  children: ReactNode
  delayMs?: number
}) {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(true), delayMs)
    return () => window.clearTimeout(timeout)
  }, [delayMs])
  return visible ? children : null
}
