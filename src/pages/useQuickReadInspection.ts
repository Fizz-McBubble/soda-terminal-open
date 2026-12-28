import { useRef, type RefObject } from 'react'
import type { AssetDiagnosticAction } from '../assetQuickRead/diagnostics'
import { convertAssetSnapshot } from '../assetQuickRead/snapshotAdapter'
import { prepareAssetSnapshotExport } from '../assetQuickRead/snapshotRecovery'
import {
  prepareAssetQuickReadImport,
  type AssetQuickReadImportPlan,
  type AssetQuickReadSyncMode,
} from '../assetQuickRead/accountImport'
import {
  AssetQuickReadImportError,
  AssetQuickReadRegionError,
  AssetReviewError,
} from '../assetQuickRead/importErrors'
import { savePendingAssetResult } from '../assetQuickRead/pendingResult'
import { assetQuickReadErrorMessage as message } from './assetQuickReadControllerContract'
import type { Reviewed } from './assetQuickReadControllerPreview'
import type { AssetQuickReadState } from './assetQuickReadEntryContract'

interface InspectionOptions {
  targetAccountId: string | undefined
  generation: RefObject<number>
  isEn: boolean
  recordFailure: (
    stage: 'import',
    failure: unknown,
    job: null,
    action: AssetDiagnosticAction,
    feedbackScope?: number,
  ) => void
  setPendingSaveNotice: (notice: string) => void
  setReview: (review: Reviewed) => void
  setState: (state: AssetQuickReadState) => void
}

export function useQuickReadInspection({
  targetAccountId,
  generation,
  isEn,
  recordFailure,
  setPendingSaveNotice,
  setReview,
  setState,
}: InspectionOptions) {
  const readStartedAt = useRef<number | undefined>(undefined)
  const pendingRevision = useRef<string | undefined>(undefined)

  async function inspect(
    raw: unknown,
    sha256: string,
    scope: number,
    action: AssetDiagnosticAction = 'start',
    persistPending = true,
    requestedSyncMode: AssetQuickReadSyncMode | 'live' = 'merge_only',
    liveCapture = requestedSyncMode === 'live',
  ) {
    if (generation.current !== scope) return
    const candidate = convertAssetSnapshot(raw, { snapshotSha256: sha256 })
    if (!candidate.importable && prepareAssetSnapshotExport(raw)?.pendingUpdate) {
      candidate.issues = [
        {
          code: 'snapshot_update_required',
          kind: 'snapshot',
          message:
            '这份结果的版本与当前资产快读适配不一致，请等待适配更新后重新检查。可先导出待适配资产文件；账户未修改。',
        },
      ]
    }
    let plan: AssetQuickReadImportPlan | null = null
    let issue: string | undefined, issueFailure: unknown
    if (candidate.importable && targetAccountId) {
      const liveGlobal = Boolean(
        candidate.gameRegion && liveCapture && requestedSyncMode !== 'live',
      )
      try {
        plan = await prepareAssetQuickReadImport(targetAccountId, candidate, undefined, {
          syncMode: requestedSyncMode,
          ...(liveGlobal ? { liveCapture: true } : {}),
        })
      } catch (failure) {
        issue = message(failure)
        issueFailure = failure
      }
    } else if (!targetAccountId)
      issue = isEn
        ? 'Select a target account at the top of the page before reviewing this file.'
        : '请先在页面顶部选择目标账户，再检查这份文件。'
    if (generation.current !== scope) return
    if (issue || !candidate.importable)
      recordFailure(
        'import',
        issueFailure ??
          (!targetAccountId
            ? new AssetQuickReadImportError('import_scope_changed', issue ?? '')
            : candidate.issues.some((item) => item.code === 'snapshot_update_required')
              ? new AssetQuickReadImportError('import_snapshot_update_required', issue ?? '')
              : new AssetReviewError(candidate.issues)),
        null,
        action,
        persistPending && requestedSyncMode === 'live' ? scope : undefined,
      )
    const recoveryFull =
      issueFailure instanceof AssetQuickReadImportError &&
      issueFailure.diagnosticCode === 'import_recovery_limit_reached'
    // A file for another server must not become this account's resumable read.
    if (targetAccountId && persistPending && !(issueFailure instanceof AssetQuickReadRegionError)) {
      let saved = false
      try {
        saved = await savePendingAssetResult(targetAccountId, raw, sha256, undefined, false, {
          startedAt: readStartedAt.current,
          onSaved: (revision) => {
            if (generation.current === scope) pendingRevision.current = revision
          },
        })
      } catch {
        // Keep the received result available for a local export if storage failed.
      }
      if (generation.current !== scope) return
      setPendingSaveNotice(
        saved
          ? ''
          : isEn
            ? 'The result could not be saved locally. Export it before refreshing or you may need to run another read.'
            : '结果未能自动保存在本机，请先导出；刷新后可能需要重新读取。',
      )
    }
    if (generation.current !== scope) return
    setReview({ raw, candidate, plan, issue, live: liveCapture, recoveryFull })
    setState('received')
  }

  return { inspect, readStartedAt, pendingRevision }
}
