import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  beginFeedbackAttempt,
  queueFailureFeedback,
  type FeedbackAttempt,
} from '../scanner/automaticFeedback'
import { AssetReviewError } from '../assetQuickRead/importErrors'
import type { AssetBridgeJob } from '../assetQuickRead/bridgeClient'
import {
  assetFailureDiagnostic,
  assetQuickReadStatusDiagnostic,
  type AssetDiagnosticAction,
  type AssetDiagnosticReport,
} from '../assetQuickRead/diagnostics'
import { readAssetDiagnostic, saveAssetDiagnostic } from '../assetQuickRead/feedback'
import type { AssetQuickReadState } from './AssetQuickReadEntry'

export function useAssetQuickReadDiagnostics(
  state: AssetQuickReadState,
  job: AssetBridgeJob | null,
  toolVersion: string | undefined,
  targetAccountId: string | undefined,
  activeAccountId: string | undefined,
) {
  type Action = 'connect' | 'start' | 'import'
  const pending = useRef<{ action: Action; scope: number; attempt: FeedbackAttempt } | null>(null)
  useLayoutEffect(() => {
    pending.current = null
  }, [targetAccountId, activeAccountId])

  // Only explicit operations capture consent. Polls use the originating read's generation.
  function beginAction(action: Action, scope: number) {
    const attempt = beginFeedbackAttempt()
    pending.current = attempt ? { action, scope, attempt } : null
  }

  const [diagnostic, setDiagnostic] = useState<AssetDiagnosticReport | null>(readAssetDiagnostic)
  const currentStatusDiagnostic = useMemo(
    () => assetQuickReadStatusDiagnostic(state, job, toolVersion),
    [state, job, toolVersion],
  )

  function recordFailure(
    stage: Parameters<typeof assetFailureDiagnostic>[0],
    failure?: unknown,
    failedJob?: AssetBridgeJob | null,
    action: AssetDiagnosticAction = 'status_feedback',
    feedbackScope?: number,
  ) {
    const report = assetFailureDiagnostic(
      stage,
      failure,
      failedJob,
      // No version is verified for a failed pairing, even after an earlier successful one.
      action === 'connect' ? undefined : toolVersion,
      Date.now(),
      action,
      // A start can reject before React replaces idle or the previous terminal state.
      failure instanceof AssetReviewError
        ? 'received'
        : action === 'start' &&
            (stage === 'startup' || stage === 'connection') &&
            state !== 'capturing'
          ? 'starting'
          : state,
    )
    saveAssetDiagnostic(report)
    setDiagnostic(report)
    const current = pending.current
    if (!current || current.scope !== feedbackScope || current.action !== action) return
    pending.current = null
    if (
      !report ||
      (failure instanceof Error && failure.name === 'AbortError') ||
      [
        'uac_declined',
        'elevation_denied',
        'import_scope_changed',
        'import_account_changed',
      ].includes(report.code)
    )
      return
    queueFailureFeedback(current.attempt, report)
  }

  return { diagnostic, setDiagnostic, currentStatusDiagnostic, recordFailure, beginAction }
}
