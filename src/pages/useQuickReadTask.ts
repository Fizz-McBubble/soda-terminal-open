import { type RefObject, useRef } from 'react'
import type { AssetBridgeJob } from '../assetQuickRead/bridgeClient'
import type { AssetQuickReadState } from './assetQuickReadEntryContract'
import type { useAssetQuickReadDiagnostics } from './useAssetQuickReadDiagnostics'
import {
  expiredQuickReadConnection,
  assetQuickReadErrorMessage as message,
  assetQuickReadJobActive as active,
  type Bridge,
} from './assetQuickReadControllerContract'
import { confirmQuickReadStop, stoppedReadView } from './quickReadStop'

type Bindings = Pick<
  ReturnType<typeof useAssetQuickReadDiagnostics>,
  'recordFailure' | 'setDiagnostic'
> & {
  client: Bridge
  targetAccountId?: string
  generation: RefObject<number>
  isEn: boolean
  setJob: (value: AssetBridgeJob | null) => void
  setConnected: (value: boolean) => void
  setState: (value: AssetQuickReadState) => void
  setError: (value: string) => void
}

export function useQuickReadTask({
  client,
  targetAccountId,
  generation: generationRef,
  isEn,
  setJob,
  setConnected,
  setState,
  setError,
  recordFailure,
  setDiagnostic,
}: Bindings) {
  const ownedJob = useRef<AssetBridgeJob | null>(null)
  const starting = useRef<{ request: Promise<AssetBridgeJob>; stopping: boolean } | null>(null)

  async function startBound(directory: string, account: string, scope: number) {
    const ticket = { request: client.start(directory, account), stopping: false }
    starting.current = ticket
    try {
      const started = await ticket.request
      if (scope !== generationRef.current) {
        if (!ticket.stopping && active(started) && started.targetAccountId === account)
          await client.cancel(started.jobId)
        return null
      }
      return started
    } finally {
      if (starting.current === ticket) starting.current = null
    }
  }
  function disconnected(failure: unknown) {
    const owned = ownedJob.current
    recordFailure('waiting', failure, owned, 'start', generationRef.current)
    generationRef.current++
    // A new pairing cannot resume or cancel a job belonging to the old one.
    ownedJob.current = null
    setJob(null)
    setConnected(false)
    setState('idle')
    setError(
      active(owned)
        ? isEn
          ? 'Connection expired. Stopping was not confirmed. Check the tool before reconnecting.'
          : '连接已失效，未确认原任务已停止。请先检查工具状态，再重新连接。'
        : isEn
          ? 'Connection expired. Nothing was imported. Reconnect to Quick Read.'
          : '连接已失效，结果未导入。请重新连接资产快读。',
    )
  }
  async function performStop() {
    const scope = ++generationRef.current
    const current = () => scope === generationRef.current
    const pendingStart = starting.current
    if (pendingStart) pendingStart.stopping = true
    starting.current = null
    try {
      const owned = pendingStart ? await pendingStart.request : ownedJob.current
      if (!owned || owned.targetAccountId !== targetAccountId) {
        if (current()) {
          setError(
            isEn
              ? 'The read could not be verified. Nothing was imported.'
              : '无法核实读取任务，本次未导入。',
          )
          setState('error')
        }
        return
      }
      if (current()) ownedJob.current = owned
      const stopped = active(owned) ? await confirmQuickReadStop(client, owned, current) : owned
      if (!current() || !stopped) return
      const view = stoppedReadView(stopped, isEn)
      ownedJob.current = stopped
      setJob(stopped)
      setDiagnostic(null)
      setError(view.message)
      setState(view.state)
    } catch (failure) {
      if (current()) {
        if (expiredQuickReadConnection(failure)) return disconnected(failure)
        setJob(ownedJob.current)
        setDiagnostic(null)
        setError(message(failure))
        setState('error')
      }
    }
  }

  return { ownedJob, starting, startBound, disconnected, performStop }
}
