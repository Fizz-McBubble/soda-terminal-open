import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import type { HandoffState } from './scannerAssistantPresentation'

export function useScannerJsonReadIdentity({
  snapshot,
  effectiveSelectedAccountId,
  filePendingRef,
  setFilePending,
  setSelectedJson,
  setTaskSource,
  setHandoffState,
}: {
  snapshot: ScannerAssistantSnapshot
  effectiveSelectedAccountId: string
  filePendingRef: RefObject<boolean>
  setFilePending: (pending: boolean) => void
  setSelectedJson: (file: File | null) => void
  setTaskSource: (source: 'scanner' | 'scan-file' | 'quick-read') => void
  setHandoffState: (state: HandoffState) => void
}) {
  const sequence = useRef(0)
  const activeReader = useRef<AbortController | null>(null)
  const cancelRead = useCallback(() => {
    activeReader.current?.abort()
    activeReader.current = null
  }, [])
  useEffect(() => cancelRead, [cancelRead])

  function beginRead() {
    cancelRead()
    const reader = new AbortController()
    activeReader.current = reader
    filePendingRef.current = true
    setFilePending(true)
    return {
      requestId: ++sequence.current,
      signal: reader.signal,
      finish() {
        if (activeReader.current !== reader) return
        activeReader.current = null
        filePendingRef.current = false
        setFilePending(false)
      },
    }
  }

  const jsonTargetRef = useRef(effectiveSelectedAccountId)
  const jsonRuntimeIdentityRef = useRef(
    JSON.stringify([
      snapshot.state,
      snapshot.diagnostics?.reportId,
      snapshot.summary?.resultFileHandle,
    ]),
  )
  // Invalidate the previous scan before the child's passive effect can accept a pending file.
  // Otherwise the same transition to ready cancels the read that it just allowed.
  useLayoutEffect(() => {
    const identity = JSON.stringify([
      snapshot.state,
      snapshot.diagnostics?.reportId,
      snapshot.summary?.resultFileHandle,
    ])
    if (identity !== jsonRuntimeIdentityRef.current) {
      cancelRead()
      if (filePendingRef.current) {
        filePendingRef.current = false
        setFilePending(false)
        setSelectedJson(null)
        setHandoffState({ status: 'idle' })
      }
    }
    jsonRuntimeIdentityRef.current = identity
  }, [
    cancelRead,
    snapshot.state,
    snapshot.diagnostics?.reportId,
    snapshot.summary?.resultFileHandle,
    setHandoffState,
    filePendingRef,
    setFilePending,
    setSelectedJson,
  ])
  useLayoutEffect(() => {
    const previous = jsonTargetRef.current
    jsonTargetRef.current = effectiveSelectedAccountId
    if (previous && previous !== effectiveSelectedAccountId && filePendingRef.current) {
      cancelRead()
      filePendingRef.current = false
      setFilePending(false)
      setTaskSource('scan-file')
      setHandoffState({
        status: 'error',
        message: '目标账户已变化，请重新选择文件。账户资产尚未更新。',
        issueCode: 'scan_file_invalid',
      })
    }
  }, [
    cancelRead,
    effectiveSelectedAccountId,
    setHandoffState,
    filePendingRef,
    setFilePending,
    setTaskSource,
  ])

  return { beginRead, cancelRead }
}
