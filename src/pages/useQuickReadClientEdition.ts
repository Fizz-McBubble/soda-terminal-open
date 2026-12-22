import { useEffect, useState } from 'react'
import type { Bridge } from './assetQuickReadControllerContract'

// Probe only after pairing. Older helpers and unregistered installations keep their existing flow.
export function useQuickReadClientEdition(client: Bridge, directory: string, enabled: boolean) {
  const path = directory.trim()
  const [last, setLast] = useState<{
    path: string
    edition: 'cn' | 'global' | 'unknown'
    liveSupported?: boolean | null
  }>()
  useEffect(() => {
    if (!enabled || !path || !client.clientEdition) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      void client
        .clientEdition?.(path, controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) setLast({ path, ...result })
        })
        .catch(() => {
          // An unavailable optional probe is not evidence of a region.
          if (!controller.signal.aborted) setLast(undefined)
        })
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [client, enabled, path])
  return enabled && last?.path === path ? last : undefined
}
