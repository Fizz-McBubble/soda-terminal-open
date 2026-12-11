import { useAppLocale } from '../i18n/translate'
import { useAssetQuickReadPolling } from './useAssetQuickReadPolling'
import { downloadAssetQuickReadSnapshot } from './assetQuickReadSnapshotDownload'
import {
  assetFailureDiagnostic,
  assetQuickReadStatusDiagnostic,
  type AssetDiagnosticAction,
  type AssetDiagnosticReport,
} from '../assetQuickRead/diagnostics'
import { readAssetDiagnostic, saveAssetDiagnostic } from '../assetQuickRead/feedback'
import { AssetQuickReadFeedback } from './AssetQuickReadFeedback'
import { assetFailureGuidance } from '../assetQuickRead/diagnosticGuidance'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { inspectAssetQuickReadFile } from '../assetQuickRead/fileInspection'
import { AssetQuickReadEntry, type AssetQuickReadState } from './AssetQuickReadEntry'
import { AssetQuickReadBridgeClient, type AssetBridgeJob } from '../assetQuickRead/bridgeClient'
import { convertAssetSnapshot } from '../assetQuickRead/snapshotAdapter'
import {
  prepareAssetSnapshotExport,
  assetCompatibilityMessage,
  isUnverifiedPendingAssetSnapshot,
  restorePendingSnapshotByOriginalDigest,
} from '../assetQuickRead/snapshotRecovery'
import {
  confirmAssetQuickReadImport,
  prepareAssetQuickReadImport,
  readLatestAssetQuickReadRecovery,
  restoreAssetQuickReadImport,
  type AssetQuickReadImportPlan,
} from '../assetQuickRead/accountImport'
import { previewOf, type Reviewed } from './assetQuickReadControllerPreview'
import { AssetQuickReadImportError } from '../assetQuickRead/importErrors'
import { AssetQuickReadRecovery } from './AssetQuickReadRecovery'
import { AssetQuickReadPendingResult } from './AssetQuickReadPendingResult'
import { usePendingAssetResult } from './usePendingAssetResult'
import { savePendingAssetResult, clearPendingAssetResult } from '../assetQuickRead/pendingResult'
import { AssetQuickReadInstallerAction } from './AssetQuickReadInstallerAction'
import { assetQuickReadDownloadAvailable } from '../assetQuickRead/distribution'
import { setPublicScannerActiveAccount } from '../accounts/publicScannerAccountCreation'
import {
  readAssetQuickReadDirectory,
  saveAssetQuickReadDirectory,
} from '../assetQuickRead/directoryPreference'
import {
  assetQuickReadErrorMessage as message,
  assetQuickReadConnectionErrorMessage,
  assetQuickReadConnectionStatus,
  assetQuickReadJobActive as active,
  type Bridge,
  type AssetQuickReadControllerProps as Props,
} from './assetQuickReadControllerContract'
export type { AssetQuickReadWorkbenchView } from './assetQuickReadControllerContract'
// Keep the workbench DOM stable; the account binding below invalidates owned work synchronously.
export function AssetQuickReadController(props: Props) {
  return <AccountBoundQuickRead {...props} />
}
function AccountBoundQuickRead({
  targetAccountId,
  targetAccountName,
  activeAccountId,
  onImported,
  onTaskStart,
  client: suppliedClient,
  blocked = false,
  liveReadAvailable = true,
  preparationCondensed = false,
  onViewAssets,
  riskNoticeHref,
  workbench,
}: Props) {
  const locale = useAppLocale()
  const isEn = locale === 'en'
  const [client] = useState<Bridge>(() => suppliedClient ?? new AssetQuickReadBridgeClient())
  const [connected, setConnected] = useState(false)
  const [toolVersion, setToolVersion] = useState<string | undefined>()
  const [directory, setDirectory] = useState(readAssetQuickReadDirectory)
  const changeDirectory = (value: string) => {
    setDirectory(value)
    saveAssetQuickReadDirectory(value)
  }
  const [state, setState] = useState<AssetQuickReadState>('idle')
  const [job, setJob] = useState<AssetBridgeJob | null>(null)
  const [review, setReview] = useState<Reviewed | null>(null)
  const canVerifyOriginal = state === 'received' && isUnverifiedPendingAssetSnapshot(review?.raw)
  const safeExport = useMemo(
    () => (review ? prepareAssetSnapshotExport(review.raw) : null),
    [review],
  )
  const [error, setError] = useState('')
  const [diagnostic, setDiagnostic] = useState<AssetDiagnosticReport | null>(readAssetDiagnostic)
  const recordFailure = (
    stage: Parameters<typeof assetFailureDiagnostic>[0],
    failure?: unknown,
    failedJob?: AssetBridgeJob | null,
    action: AssetDiagnosticAction = 'status_feedback',
  ) => {
    const report = assetFailureDiagnostic(
      stage,
      failure,
      failedJob,
      toolVersion,
      Date.now(),
      action,
      state,
    )
    saveAssetDiagnostic(report)
    setDiagnostic(report)
  }
  const [completion, setCompletion] = useState('')
  const [pendingSaveNotice, setPendingSaveNotice] = useState('')
  const [recoveryKey, setRecoveryKey] = useState('')
  const [recoveryNotice, setRecoveryNotice] = useState('')
  const [recoveryAvailable, setRecoveryAvailable] = useState(false)
  const [restoreArmed, setRestoreArmed] = useState(false)
  const [restoreFailure, setRestoreFailure] = useState('')
  const [restoring, setRestoring] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const connectionAbort = useRef<AbortController | null>(null)
  const [operation, setOperation] = useState<string | null>(null)
  const operationRef = useRef<string | null>(null)
  const operationId = useRef(0)
  const accountReady = Boolean(targetAccountId && targetAccountId === activeAccountId)
  const pending = usePendingAssetResult(targetAccountId, accountReady)
  const pendingBlocksReplacement = Boolean(targetAccountId) && pending.state.status !== 'none'
  const recoveryBusy = state === 'starting' || state === 'capturing' || active(job)
  const generation = useRef(0)
  const ownedJob = useRef<AssetBridgeJob | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    generation.current++
    connectionAbort.current?.abort()
    connectionAbort.current = null
    operationId.current++
    const owned = ownedJob.current
    ownedJob.current = null
    if (active(owned)) void client.cancel(owned!.jobId).catch(() => undefined)
    operationRef.current = null
    // This externally changed transaction identity must reset before paint, without remounting the shared workbench.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOperation(null)
    setConnected(false)
    setJob(null)
    setReview(null)
    setState('idle')
    setError('')
    setPendingSaveNotice('')
    setCompletion('')
    setRecoveryKey('')
    setRecoveryAvailable(false)
    setRecoveryNotice('')
    setRestoreArmed(false)
    setRestoreFailure('')
    setRestoring(false)
    setSelecting(false)
  }, [targetAccountId, client])
  useEffect(() => {
    const guard = generation
    guard.current++
    return () => {
      guard.current++
      connectionAbort.current?.abort()
      const owned = ownedJob.current
      if (active(owned)) void client.cancel(owned!.jobId).catch(() => undefined)
    }
  }, [client])
  useEffect(() => {
    if (!targetAccountId || !accountReady || recoveryBusy || (state === 'completed' && recoveryKey))
      return
    let cancelled = false
    void readLatestAssetQuickReadRecovery(targetAccountId)
      .then((saved) => {
        if (cancelled) return
        setRecoveryKey(saved?.recoveryKey ?? '')
        setRecoveryAvailable(saved?.canRestore ?? false)
        setRecoveryNotice(
          saved
            ? (saved.unavailableReason ??
                (isEn
                  ? `Quick Read recovery copy saved on ${new Date(saved.createdAt).toLocaleString(locale)}.`
                  : `已保存 ${new Date(saved.createdAt).toLocaleString(locale)} 的资产快读导入恢复副本。`))
            : '',
        )
      })
      .catch(() => {
        if (!cancelled)
          setRecoveryNotice(
            isEn
              ? 'The recovery copy could not be read. Reopen this page to retry. Your account is unchanged.'
              : '暂时无法读取资产快读恢复副本，请重新进入本页再试；账户未修改。',
          )
      })
    return () => {
      cancelled = true
    }
  }, [targetAccountId, accountReady, recoveryBusy, state, recoveryKey, locale, isEn])
  async function inspect(
    raw: unknown,
    sha256: string,
    scope: number,
    action: AssetDiagnosticAction = 'start',
    persistPending = true,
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
    let issue: string | undefined
    let issueFailure: unknown
    if (candidate.importable && targetAccountId) {
      try {
        plan = await prepareAssetQuickReadImport(targetAccountId, candidate)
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
          new AssetQuickReadImportError(
            !targetAccountId
              ? 'import_scope_changed'
              : candidate.issues.some((item) => item.code === 'snapshot_update_required')
                ? 'import_snapshot_update_required'
                : 'import_review_required',
            issue ?? '',
          ),
        null,
        action,
      )
    setReview({ raw, candidate, plan, issue })
    setState('received')
    if (targetAccountId && persistPending) {
      try {
        const saved = await savePendingAssetResult(targetAccountId, raw, sha256)
        if (generation.current === scope)
          setPendingSaveNotice(
            saved
              ? ''
              : isEn
                ? 'The result could not be saved locally. Export it before refreshing or you may need to run another read.'
                : '结果未能自动保存在本机，请先导出；刷新后可能需要重新读取。',
          )
      } catch {
        if (generation.current === scope)
          setPendingSaveNotice(
            isEn
              ? 'The result could not be saved locally. Export it before refreshing or you may need to run another read.'
              : '结果未能自动保存在本机，请先导出；刷新后可能需要重新读取。',
          )
      }
    }
  }
  useAssetQuickReadPolling({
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
  })
  async function performConnect(launchIfMissing = true) {
    const scope = generation.current
    const controller = new AbortController()
    connectionAbort.current = controller
    setError('')
    try {
      const health = await client.connect({ launchIfMissing, signal: controller.signal })
      if (scope === generation.current) {
        setToolVersion(health.version)
        setConnected(true)
        setState('idle')
      }
    } catch (failure) {
      if (scope === generation.current) {
        setConnected(false)
        recordFailure('connection', failure, null, 'connect')
        setError(assetQuickReadConnectionErrorMessage(failure))
      }
      throw failure
    } finally {
      if (connectionAbort.current === controller) connectionAbort.current = null
    }
  }
  async function performStart() {
    if (pendingBlocksReplacement) return
    if (!targetAccountId || !directory.trim())
      throw new Error(
        isEn
          ? 'Select an account and enter the game installation directory.'
          : '请先选择账户并填写游戏安装目录。',
      )
    const scope = ++generation.current
    onTaskStart?.()
    setError('')
    setReview(null)
    setRecoveryKey('')
    setRecoveryAvailable(false)
    setRecoveryNotice('')
    setRestoreArmed(false)
    setCompletion('')
    setDiagnostic(null)
    setState('starting')
    try {
      const started = await client.start(directory, targetAccountId)
      if (scope !== generation.current) {
        if (active(started)) await client.cancel(started.jobId)
        return
      }
      if (started.targetAccountId !== targetAccountId)
        throw new Error(
          isEn
            ? 'The tool is not connected to the selected account. The read did not start.'
            : '工具未绑定到所选账户，未开始本次读取。',
        )
      ownedJob.current = started
      setJob(started)
      setState(started.state)
      if (started.state === 'error' || started.state === 'timed_out') {
        recordFailure(
          started.state === 'timed_out' ? 'waiting' : 'startup',
          undefined,
          started,
          'start',
        )
        if (started.state === 'error')
          setError(
            assetCompatibilityMessage(started.code) ??
              assetFailureGuidance(started.code, started.diagnostics)?.problem ??
              (isEn
                ? 'Quick Read could not finish this read. Check the tool status and retry.'
                : '资产快读未完成本次读取，请核对准备状态后再试。'),
          )
      }
    } catch (failure) {
      if (scope === generation.current) {
        recordFailure('startup', failure, null, 'start')
        setError(message(failure))
        setState('error')
      }
      throw failure
    }
  }
  async function performStop() {
    const scope = ++generation.current
    const owned = ownedJob.current
    try {
      if (active(owned)) {
        const stopped = await client.cancel(owned!.jobId)
        if (scope !== generation.current) return
        ownedJob.current = stopped
        setJob(stopped)
      }
      if (scope === generation.current) setState('stopped')
    } catch (failure) {
      if (scope === generation.current) {
        setError(message(failure))
        setState('error')
      }
      throw failure
    }
  }
  async function performInspectFile(file: File) {
    if (pending.state.status === 'error') return
    const scope = ++generation.current
    onTaskStart?.()
    setError('')
    const verifyingOriginal = canVerifyOriginal
    setPendingSaveNotice('')
    try {
      if (!targetAccountId || !accountReady)
        throw new Error(isEn ? 'Select the target account first.' : '请先选择当前接收账户。')
      const result = await inspectAssetQuickReadFile(
        file,
        targetAccountId,
        () => generation.current === scope,
        verifyingOriginal ? review?.candidate.snapshotSha256 : undefined,
      )
      if (!result || generation.current !== scope) return
      if (result.kind === 'blocked') {
        if (result.refreshPending) pending.retry()
        if (verifyingOriginal) setPendingSaveNotice(result.message)
        else {
          setReview(null)
          setError(result.message)
          setState('idle')
        }
        return
      }
      if (!result.fromPending) {
        setReview(null)
        setRecoveryKey('')
        setRecoveryAvailable(false)
        setRecoveryNotice('')
        setRestoreArmed(false)
        setCompletion('')
      }
      await inspect(result.raw, result.sha256, scope, 'inspect_file', !result.fromPending)
    } catch (failure) {
      if (scope === generation.current) {
        recordFailure('result', failure, null, 'inspect_file')
        const fileError =
          failure instanceof SyntaxError
            ? isEn
              ? 'This file is not valid JSON and could not be read.'
              : '文件不是有效的 JSON，未读取。'
            : message(failure)
        if (verifyingOriginal) setPendingSaveNotice(fileError)
        else {
          setError(fileError)
          setState('error')
        }
      }
    }
  }
  async function performImportResult() {
    if (!review?.plan || !targetAccountId) return
    const scope = generation.current
    try {
      const receipt = await confirmAssetQuickReadImport(review.candidate, review.plan, {
        accountId: targetAccountId,
        snapshotSha256: review.candidate.snapshotSha256,
        sameGameAccountAndCounts: true,
        observedDiscCount: review.candidate.counts.discs,
      })
      if (scope !== generation.current) return
      setRecoveryKey(receipt.recoveryKey)
      setRecoveryAvailable(true)
      setRecoveryNotice(
        isEn
          ? 'The pre-import recovery copy is saved on this device. You can reopen this page to view it.'
          : '本次导入前的恢复副本已保存在本机，重新进入本页仍可查看。',
      )
      setCompletion(
        isEn
          ? `Processed ${receipt.observedAgents} Agents and ${receipt.observedDiscs} Drive Discs. Your account now has ${receipt.totalDiscs} discs. The pre-import recovery copy is saved locally.`
          : `已处理 ${receipt.observedAgents} 位代理人和 ${receipt.observedDiscs} 张驱动盘。账户盘库共 ${receipt.totalDiscs} 张；本次导入前的恢复副本已保存在本机。`,
      )
      setState('completed')
      void clearPendingAssetResult(targetAccountId, review.candidate.snapshotSha256).catch(
        () => undefined,
      )
      onImported?.()
    } catch (failure) {
      if (scope === generation.current) {
        recordFailure('import', failure, null, 'import')
        setError(message(failure))
        await inspect(review.raw, review.candidate.snapshotSha256, scope, 'import')
      }
      throw failure
    }
  }
  const exportResult = () => downloadAssetQuickReadSnapshot(safeExport)
  async function performRestore() {
    const scope = generation.current
    if (
      !restoreArmed ||
      !accountReady ||
      recoveryBusy ||
      !targetAccountId ||
      !recoveryKey ||
      !recoveryAvailable ||
      restoring
    )
      return
    setRestoring(true)
    setError('')
    setRestoreFailure('')
    try {
      await restoreAssetQuickReadImport(targetAccountId, recoveryKey, 'restore_asset_quick_read')
      if (scope !== generation.current) return
      setCompletion(
        isEn
          ? 'Your pre-import data was restored. The recovery copy is still available.'
          : '已恢复到本次导入前，恢复副本继续保留。',
      )
      setRecoveryKey('')
      setRecoveryAvailable(false)
      setRecoveryNotice(
        isEn
          ? 'Your data from before the Quick Read import was restored. The recovery copy is still available.'
          : '已恢复到这次资产快读导入前，恢复副本继续保留。',
      )
      setRestoreArmed(false)
      onImported?.()
    } catch (failure) {
      if (scope === generation.current) {
        recordFailure('import', failure, null, 'restore')
        setRestoreFailure(message(failure))
      }
    } finally {
      if (scope === generation.current) setRestoring(false)
    }
  }
  async function performSelectTarget() {
    if (!targetAccountId || selecting || active(ownedJob.current)) return
    const scope = generation.current
    setSelecting(true)
    setError('')
    try {
      await setPublicScannerActiveAccount(targetAccountId)
      if (scope !== generation.current) return
      onImported?.()
      if (review) await inspect(review.raw, review.candidate.snapshotSha256, scope)
    } catch (failure) {
      if (scope === generation.current) setError(message(failure))
    } finally {
      if (scope === generation.current) setSelecting(false)
    }
  }
  const busy = recoveryBusy || operation !== null || restoring || selecting || downloading
  const hasTask = state !== 'idle' || Boolean(review) || operation === 'file'
  async function runOperation(name: string, action: () => Promise<void>) {
    if (blocked || operationRef.current || recoveryBusy || downloading) return
    const scope = generation.current
    const token = ++operationId.current
    operationRef.current = name
    setOperation(name)
    try {
      await action()
    } finally {
      if (operationId.current === token && operationRef.current === name) {
        operationRef.current = null
        if (
          generation.current === scope ||
          name === 'start' ||
          name === 'file' ||
          name === 'discard' ||
          name === 'restart'
        )
          setOperation(null)
      }
    }
  }
  const connect = () => runOperation('connect', () => performConnect(true))
  const connectAfterInstallation = () => runOperation('connect', () => performConnect(false))
  const start = () => runOperation('start', performStart)
  const inspectFile = (file: File) => runOperation('file', () => performInspectFile(file))
  const importResult = () => runOperation('import', performImportResult)
  const restore = () => runOperation('restore', performRestore)
  const selectTarget = () => runOperation('select', performSelectTarget)
  const discardResult = () =>
    runOperation('discard', async () => {
      if (state !== 'received') return
      const scope = generation.current
      if (targetAccountId && review)
        await clearPendingAssetResult(targetAccountId, review.candidate.snapshotSha256)
      if (scope !== generation.current) return
      generation.current++
      ownedJob.current = null
      setJob(null)
      setReview(null)
      setError('')
      setCompletion('')
      setPendingSaveNotice('')
      pending.retry()
      setState('idle')
    })
  const prepareAgain = () =>
    runOperation('restart', async () => {
      if (!['completed', 'error', 'stopped', 'timed_out'].includes(state) || active(job)) return
      generation.current++
      ownedJob.current = null
      setJob(null)
      setReview(null)
      setError('')
      setCompletion('')
      setRestoreArmed(false)
      pending.retry()
      setState('idle')
    })
  async function stop() {
    if (operationRef.current === 'stop') return
    const token = ++operationId.current
    operationRef.current = 'stop'
    setOperation('stop')
    try {
      await performStop()
    } finally {
      if (operationId.current === token && operationRef.current === 'stop') {
        operationRef.current = null
        setOperation(null)
      }
    }
  }
  const filePicker = (
    <input
      ref={fileInput}
      hidden
      type="file"
      accept=".json,application/json"
      aria-label={isEn ? 'Choose a Quick Read result file' : '选择资产快读候选文件'}
      onChange={(event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (file) void inspectFile(file)
      }}
    />
  )
  const showFailureDiagnostic =
    state === 'error' ||
    Boolean(error) ||
    (state === 'received' && Boolean(review?.issue || (review && !review.candidate.importable)))
  const currentStatusDiagnostic = useMemo(
    () => assetQuickReadStatusDiagnostic(state, job, toolVersion),
    [state, job, toolVersion],
  )
  const diagnosticFeedback = (status: { message: string; role: 'alert' | 'status' }) => (
    <AssetQuickReadFeedback
      report={showFailureDiagnostic ? diagnostic : workbench ? currentStatusDiagnostic : null}
      workspaceMessage={status.message}
      workspaceMessageRole={status.role}
      inline={Boolean(workbench)}
    />
  )
  const taskExtras = (status: { message: string; role: 'alert' | 'status' }) => (
    <>
      {!workbench && (
        <AssetQuickReadFeedback
          report={showFailureDiagnostic ? diagnostic : null}
          workspaceMessage={status.message}
          workspaceMessageRole={status.role}
        />
      )}
      {state === 'error' && active(job) && (
        <div className="asset-quick-read__recovery">
          <p>
            {isEn
              ? 'The tool may still be waiting after a connection failure. Stop this read before reconnecting.'
              : '连接失败时工具可能仍在等待；先尝试停止本次资产快读，再重新连接。'}
          </p>
          <button
            type="button"
            className="button button--quiet"
            onClick={() => void stop().catch(() => undefined)}
          >
            {isEn ? 'Try to stop this read' : '尝试停止本次资产快读'}
          </button>
        </div>
      )}
      {targetAccountId && !accountReady && !active(job) && (
        <div className="asset-quick-read__recovery">
          <p>
            {isEn
              ? `Set “${targetAccountName}” as the target account before reading or confirming the result.`
              : `先将“${targetAccountName}”设为当前接收账户，再开始资产快读或确认结果。`}
          </p>
          <button
            type="button"
            className="button button--quiet"
            disabled={blocked || busy}
            onClick={() => void selectTarget()}
          >
            {selecting
              ? isEn
                ? 'Switching…'
                : '切换中…'
              : isEn
                ? 'Use selected account'
                : '使用所选接收账户'}
          </button>
        </div>
      )}
    </>
  )
  const recovery =
    recoveryNotice && !recoveryBusy && (!workbench || state === 'completed' || state === 'idle') ? (
      <AssetQuickReadRecovery
        key={`${targetAccountId}:${recoveryKey}`}
        mode={workbench ? 'current' : 'legacy'}
        restoreLabel={state === 'completed' ? '撤销本次导入' : '撤销上次导入'}
        notice={recoveryNotice}
        targetAccountName={targetAccountName}
        hasRecovery={Boolean(recoveryKey)}
        disabled={blocked || busy || !accountReady || !recoveryAvailable}
        armed={restoreArmed}
        restoring={restoring}
        failureMessage={restoreFailure}
        onArm={() => {
          setRestoreFailure('')
          setRestoreArmed(true)
        }}
        onCancel={() => {
          setRestoreFailure('')
          setRestoreArmed(false)
        }}
        onRestore={restore}
      />
    ) : null
  const preview = useMemo(() => (review ? previewOf(review, locale) : undefined), [review, locale])
  const entry = (
    <AssetQuickReadEntry
      targetRequired
      liveReadAvailable={liveReadAvailable}
      preparationCondensed={preparationCondensed}
      resumeAvailable={pending.state.status === 'available'}
      pendingResultStatus={targetAccountId ? pending.state.status : 'none'}
      onViewAssets={onViewAssets}
      downloadAvailable={assetQuickReadDownloadAvailable()}
      diagnosticAction={workbench ? diagnosticFeedback : undefined}
      installer={
        workbench && liveReadAvailable ? (
          <AssetQuickReadInstallerAction
            connected={connected}
            toolVersion={connected ? toolVersion : null}
            blocked={
              blocked ||
              recoveryBusy ||
              state === 'received' ||
              operation !== null ||
              restoring ||
              selecting
            }
            onConnect={connect}
            onReturnConnect={connectAfterInstallation}
            onBusyChange={setDownloading}
          />
        ) : undefined
      }
      riskNoticeHref={riskNoticeHref}
      blocked={blocked || operation !== null || restoring || selecting || downloading}
      capability={connected ? 'ready' : 'unavailable'}
      connectedBridgeVersion={connected ? toolVersion : undefined}
      state={state}
      installationDirectory={directory}
      onDirectoryChange={changeDirectory}
      onConnect={liveReadAvailable && !active(job) ? connect : undefined}
      targetAccountId={targetAccountId}
      targetAccountName={targetAccountName}
      onStart={
        liveReadAvailable &&
        accountReady &&
        !pendingBlocksReplacement &&
        directory.trim() &&
        !active(job)
          ? start
          : undefined
      }
      onStop={stop}
      onInspectFile={() => fileInput.current?.click()}
      onVerifyOriginalFile={canVerifyOriginal ? () => fileInput.current?.click() : undefined}
      preview={preview}
      canImport={accountReady && Boolean(review?.plan?.importable)}
      onImport={importResult}
      onDiscard={discardResult}
      onPrepareAgain={active(job) ? undefined : prepareAgain}
      onExport={safeExport ? exportResult : undefined}
      elapsedSeconds={
        job?.readyAt && job.remainingSeconds !== null
          ? Math.max(0, 180 - job.remainingSeconds)
          : undefined
      }
      remainingSeconds={job?.readyAt ? (job.remainingSeconds ?? undefined) : undefined}
      resultSaveNotice={pendingSaveNotice}
      transactionNotice={
        isEn
          ? 'Import updates the observed Agent progress and Drive Discs. A recovery copy is saved first. Unobserved assets and disc tags are kept. You can edit your data afterwards.'
          : '导入会更新本次读到的代理人养成与驱动盘，之后仍可自行修改。导入前自动保存恢复副本；未读取的资产与盘标签保留。'
      }
      errorMessage={
        (workbench ? assetQuickReadConnectionStatus(error, diagnostic) : error) ||
        (connected && !targetAccountId
          ? isEn
            ? 'Select a target account at the top of the page.'
            : '请先在页面顶部选择目标账户。'
          : connected && !directory.trim() && state === 'idle'
            ? isEn
              ? 'Enter the game installation directory to prepare Quick Read.'
              : '请填写游戏安装目录后准备资产快读。'
            : '')
      }
      completionMessage={completion}
      completionActions={workbench && state === 'completed' ? recovery : undefined}
      preparationRecovery={
        state === 'idle' && accountReady && targetAccountId ? (
          <AssetQuickReadPendingResult
            key={targetAccountId}
            state={pending.state}
            onRetry={pending.retry}
            disabled={blocked || busy}
            onContinue={(saved) => {
              const scope = generation.current
              void runOperation('continue', async () => {
                onTaskStart?.()
                const snapshot = restorePendingSnapshotByOriginalDigest(
                  saved.snapshot,
                  saved.snapshotSha256,
                )
                await inspect(snapshot, saved.snapshotSha256, scope, 'start', false)
              }).catch(() => {
                if (scope === generation.current)
                  setError(
                    isEn
                      ? 'The previous result could not be checked. It is still saved. Please retry.'
                      : '上次结果暂时无法检查，原记录保留，请重试。',
                  )
              })
            }}
          />
        ) : undefined
      }
      workbenchExtras={workbench ? taskExtras : undefined}
      pendingInspection={Boolean(workbench && operation === 'file')}
      renderParts={
        workbench
          ? (parts) =>
              workbench({
                ...parts,
                task:
                  hasTask || parts.stageActive ? (
                    <>
                      {parts.task ??
                        (operation === 'file' ? (
                          <p role="status">
                            {isEn
                              ? 'Checking the local Quick Read file. Your account is unchanged.'
                              : '正在检查本机资产快读文件，账户尚未修改。'}
                          </p>
                        ) : null)}
                    </>
                  ) : null,
                recovery: null,
                importHistory: recoveryNotice ? (
                  <>
                    <p>{recoveryNotice}</p>
                    {recovery}
                  </>
                ) : null,
                state,
                busy,
                hasTask: hasTask || parts.stageActive,
                inspectFile,
              })
          : undefined
      }
    />
  )
  return (
    <>
      {(!workbench || canVerifyOriginal) && filePicker}
      {entry}
      {!workbench && (
        <>
          {taskExtras({ message: '', role: 'status' })}
          {recovery}
        </>
      )}
    </>
  )
}
