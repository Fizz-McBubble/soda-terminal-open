import { AssetQuickReadUnavailableError } from '../assetQuickRead/launcher'
import { getAppLocale } from '../i18n/locale'
import { useEffect, type Dispatch, type RefObject, type SetStateAction } from 'react'
import type { AssetBridgeJob } from '../assetQuickRead/bridgeClient'
import { assetFailureDiagnostic, type AssetDiagnosticAction } from '../assetQuickRead/diagnostics'
import { assetFailureGuidance } from '../assetQuickRead/diagnosticGuidance'
import { assetCompatibilityMessage } from '../assetQuickRead/snapshotRecovery'
import { confirmQuickReadStop, ForeignStopResponse } from './quickReadStop'
import {
  expiredQuickReadConnection,
  assetQuickReadJobActive as active,
  assetQuickReadErrorMessage as message,
  type Bridge,
} from './assetQuickReadControllerContract'
import type { AssetQuickReadState } from './assetQuickReadEntryContract'

type PollingOptions = {
  client: Bridge
  job: AssetBridgeJob | null
  targetAccountId: string | undefined
  generation: RefObject<number>
  ownedJob: RefObject<AssetBridgeJob | null>
  inspect: (raw: unknown, sha256: string, scope: number) => Promise<void>
  recordFailure: (
    stage: Parameters<typeof assetFailureDiagnostic>[0],
    failure?: unknown,
    failedJob?: AssetBridgeJob | null,
    action?: AssetDiagnosticAction,
    feedbackScope?: number,
  ) => void
  setJob: Dispatch<SetStateAction<AssetBridgeJob | null>>
  setState: Dispatch<SetStateAction<AssetQuickReadState>>
  setError: Dispatch<SetStateAction<string>>
  disconnected: (failure: unknown) => void
}

// Keep the original effect lifetime and account generation checks together.
export function useAssetQuickReadPolling({
  client,
  job,
  targetAccountId,
  generation,
  ownedJob,
  inspect,
  recordFailure,
  setJob,
  setState,
  setError,
  disconnected,
}: PollingOptions) {
  useEffect(() => {
    if (!job || !active(job)) return
    let cancelled = false
    const scope = generation.current
    let feedbackScope: number | undefined = scope
    const currentJob = job
    let failureStage: 'startup' | 'waiting' | 'result' =
      currentJob.state === 'capturing' ? 'waiting' : 'startup'
    const valid = () => !cancelled && generation.current === scope
    const matches = (value: AssetBridgeJob | null) =>
      value?.jobId === currentJob.jobId && value.targetAccountId === targetAccountId
    let stopAttempted = false
    async function stopAfterFailure() {
      if (stopAttempted || !valid() || !matches(ownedJob.current) || !active(ownedJob.current))
        return null
      stopAttempted = true
      const stopped = await confirmQuickReadStop(client, currentJob, valid).catch(
        (error: unknown) => {
          if (error instanceof ForeignStopResponse) feedbackScope = undefined
          if (valid() && expiredQuickReadConnection(error)) disconnected(error)
          return null
        },
      )
      if (!valid() || !stopped) return null
      if (!matches(stopped)) {
        feedbackScope = undefined
        return null
      }
      if (active(stopped)) return null
      ownedJob.current = stopped
      return stopped
    }
    const timer = setTimeout(() => {
      if (!valid()) return
      void (async () => {
        try {
          const isEn = getAppLocale() === 'en'
          // The native job can outlive a dropped loopback response. Retry only the
          // read-only status GET, once, while this account still owns the same job.
          const latest = await client
            .status(currentJob.jobId)
            .catch(async (error: unknown) => {
              if (!(error instanceof AssetQuickReadUnavailableError)) throw error
              await new Promise((resolve) => setTimeout(resolve, 250))
              if (!valid() || !matches(ownedJob.current)) return null
              return client.status(currentJob.jobId)
            })
            .catch(async (failure: unknown) => {
              if (expiredQuickReadConnection(failure)) throw failure
              // The bridge refreshes before cancelling. Keep the verified terminal
              // cause instead of replacing it with a dropped status response.
              const stopped = await stopAfterFailure()
              if (stopped?.state === 'error' || stopped?.state === 'timed_out') return stopped
              if (
                failure instanceof AssetQuickReadUnavailableError &&
                stopped?.state === 'received' &&
                stopped.candidateAvailable
              )
                return stopped
              throw failure
            })
          if (!latest) return
          if (!valid()) return
          if (!matches(latest)) {
            feedbackScope = undefined
            throw new Error(
              isEn
                ? 'The read belongs to a different account. The result was not used.'
                : '资产快读任务与当前接收账户不一致，未采用结果。',
            )
          }
          ownedJob.current = latest
          if (latest.state === 'received') {
            failureStage = 'result'
            const result = await client.result(latest.jobId)
            if (!valid()) return
            if (result.jobId !== latest.jobId || result.targetAccountId !== targetAccountId) {
              feedbackScope = undefined
              throw new Error(
                isEn
                  ? 'The result does not match the current account or read. It was not used.'
                  : '读取结果的账户或任务不一致，未采用结果。',
              )
            }
            await inspect(result.snapshot, result.sha256, scope)
            if (valid()) setJob(latest)
          } else {
            setJob(latest)
            setState(latest.state)
            if (latest.state === 'error' || latest.state === 'timed_out')
              recordFailure(
                latest.state === 'timed_out' || latest.readyAt ? 'waiting' : 'startup',
                undefined,
                latest,
                'start',
                scope,
              )
            if (latest.state === 'error')
              setError(
                assetCompatibilityMessage(latest.code) ??
                  assetFailureGuidance(latest.code, latest.diagnostics)?.problem ??
                  (isEn
                    ? 'The read did not finish. Check the game directory, administrator permission and tool status before retrying.'
                    : '资产快读未完成本次读取，请核对游戏目录、管理员授权与准备状态后再试。'),
              )
          }
        } catch (failure) {
          if (valid()) {
            if (expiredQuickReadConnection(failure)) return disconnected(failure)
            recordFailure(
              failureStage,
              failure,
              ownedJob.current ?? currentJob,
              'start',
              feedbackScope,
            )
            setError(message(failure))
            setState('error')
            const failedJob = ownedJob.current
            if (active(failedJob)) {
              const stopped = await stopAfterFailure()
              if (valid() && stopped) setJob(stopped)
            } else {
              // Result validation can fail after the service already finished.
              // Do not leave the previous polling job holding the workspace busy.
              setJob(failedJob)
            }
          }
        }
      })()
    }, 1000)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // The binding generation invalidates results when the selected account changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, job, targetAccountId])
}
