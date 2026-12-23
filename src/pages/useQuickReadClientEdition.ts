import { useEffect, useMemo, useState } from 'react'
import type { Bridge } from './assetQuickReadControllerContract'

// Probe only after pairing. Older helpers and unregistered installations keep their existing flow.
export function useQuickReadClientEdition(client: Bridge, directory: string, enabled: boolean) {
  const path = directory.trim()
  const probe = useMemo(() => ({ client, path, enabled }), [client, path, enabled])
  const [last, setLast] = useState<{
    probe: typeof probe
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
          if (!controller.signal.aborted) setLast({ probe, ...result })
        })
        .catch(() => {
          // An unavailable optional probe is not evidence of a region.
          if (!controller.signal.aborted) setLast({ probe, edition: 'unknown' })
        })
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [client, enabled, path, probe])
  if (!enabled || !path || !client.clientEdition) return undefined
  if (last?.probe !== probe) return { edition: 'unknown' as const, pending: true }
  return { edition: last.edition, liveSupported: last.liveSupported, pending: false }
}
