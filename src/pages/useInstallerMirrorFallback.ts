import { useState, useRef, useEffect } from 'react'
import {
  shouldAutoSwitchToDirectMirror,
  triggerDirectMirrorDownload,
  type VerifiedDirectMirror,
} from '../scanner/installerDirectMirrors'
import type { useInstallerTransfer } from '../scanner/useInstallerTransfer'
type Transfer = Pick<
  ReturnType<typeof useInstallerTransfer>,
  'pending' | 'state' | 'bytes' | 'transfer' | 'timedOut' | 'cancel'
>
export function useInstallerMirrorFallback({
  isEn,
  directMirror,
  pending,
  state,
  bytes,
  expectedSize,
  transfer,
  timedOut,
  cancel,
}: Transfer & { isEn: boolean; directMirror: VerifiedDirectMirror | null; expectedSize: number }) {
  const [mirrorSwitched, setMirrorSwitched] = useState(false)
  const downloadStartedAtRef = useRef<number | null>(null)
  const autoMirrorTriggeredRef = useRef(false)
  function beginDownload() {
    setMirrorSwitched(false)
    downloadStartedAtRef.current = Date.now()
    autoMirrorTriggeredRef.current = false
  }
  const emphasizeMirror = mirrorSwitched || state === 'error' || transfer?.phase === 'retrying'
  const showDirectMirror = Boolean(directMirror && emphasizeMirror)
  useEffect(() => {
    if (isEn || !directMirror || autoMirrorTriggeredRef.current) return
    const checkAndSwitch = () => {
      if (autoMirrorTriggeredRef.current) return
      const startedAt = downloadStartedAtRef.current
      if (!startedAt && state !== 'error') return
      const elapsedMs = startedAt ? Date.now() - startedAt : 0
      if (
        shouldAutoSwitchToDirectMirror({
          elapsedMs,
          bytes,
          expectedSize,
          state,
          hasTransfer: Boolean(transfer),
          phase: transfer?.phase,
          timedOut,
        })
      ) {
        autoMirrorTriggeredRef.current = true
        setMirrorSwitched(true)
        if (pending) cancel()
        triggerDirectMirrorDownload(directMirror)
      }
    }
    checkAndSwitch()
    if (!pending) return
    const timer = window.setInterval(checkAndSwitch, 1000)
    return () => window.clearInterval(timer)
  }, [isEn, directMirror, pending, state, bytes, expectedSize, transfer, timedOut, cancel])
  return { mirrorSwitched, showDirectMirror, beginDownload }
}
