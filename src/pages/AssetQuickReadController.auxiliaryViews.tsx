import { lazy, Suspense } from 'react'
import type { ReactNode, RefObject } from 'react'
import type { AssetDiagnosticReport } from '../assetQuickRead/diagnostics'
import type { AssetQuickReadState } from './assetQuickReadEntryContract'
import type { AssetQuickReadControllerProps as Props } from './assetQuickReadControllerContract'
import type { Reviewed } from './assetQuickReadControllerPreview'
import { AssetQuickReadFeedback } from './AssetQuickReadFeedback'
import { AssetQuickReadRecovery } from './AssetQuickReadRecovery'

export function QuickReadFilePicker({
  isEn,
  fileInput,
  inspectFile,
}: {
  isEn: boolean
  fileInput: RefObject<HTMLInputElement | null>
  inspectFile: (file: File) => Promise<void>
}) {
  return (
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
}

type QuickReadStatus = { message: string; role: 'alert' | 'status' }

export function QuickReadAuxiliaryViews({
  children,
  isEn,
  state,
  error,
  review,
  workbench,
  diagnostic,
  currentStatusDiagnostic,
  activeJob,
  stop,
  targetAccountId,
  targetAccountName,
  accountReady,
  blocked,
  busy,
  selectTarget,
  selecting,
  recoveryNotice,
  recoveryBusy,
  recoveryKey,
  recoveryAvailable,
  restoreArmed,
  restoring,
  restoreFailure,
  onRestoreToggle,
  restore,
}: {
  children: (views: {
    diagnosticFeedback: (status: QuickReadStatus) => ReactNode
    taskExtras: (status: QuickReadStatus) => ReactNode
    recovery: ReactNode
  }) => ReactNode
  isEn: boolean
  state: AssetQuickReadState
  error: string
  review: Reviewed | null
  workbench: boolean
  diagnostic: AssetDiagnosticReport | null
  currentStatusDiagnostic: AssetDiagnosticReport | null
  activeJob: boolean
  stop: () => Promise<void>
  targetAccountId: Props['targetAccountId']
  targetAccountName: Props['targetAccountName']
  accountReady: boolean
  blocked: boolean
  busy: boolean
  selectTarget: () => Promise<void>
  selecting: boolean
  recoveryNotice: string
  recoveryBusy: boolean
  recoveryKey: string
  recoveryAvailable: boolean
  restoreArmed: boolean
  restoring: boolean
  restoreFailure: string
  onRestoreToggle: (armed: boolean) => void
  restore: () => Promise<void>
}) {
  const showFailureDiagnostic =
    state === 'error' ||
    Boolean(error) ||
    (state === 'received' && Boolean(review?.issue || (review && !review.candidate.importable)))
  const diagnosticFeedback = (status: QuickReadStatus) => (
    <AssetQuickReadFeedback
      report={showFailureDiagnostic ? diagnostic : workbench ? currentStatusDiagnostic : null}
      workspaceMessage={status.message}
      workspaceMessageRole={status.role}
      inline={workbench}
    />
  )
  const taskExtras = (status: QuickReadStatus) => (
    <>
      {!workbench && (
        <AssetQuickReadFeedback
          report={showFailureDiagnostic ? diagnostic : null}
          workspaceMessage={status.message}
          workspaceMessageRole={status.role}
        />
      )}
      {state === 'error' && activeJob && (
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
      {targetAccountId && !accountReady && !activeJob && (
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
        onArm={() => onRestoreToggle(true)}
        onCancel={() => onRestoreToggle(false)}
        onRestore={restore}
      />
    ) : null
  return children({ diagnosticFeedback, taskExtras, recovery })
}

const QuickReadCopies = lazy(() =>
  import('../components/dataCenter/RestoreRecoveryCopies').then(({ RestoreRecoveryCopies }) => ({
    default: RestoreRecoveryCopies,
  })),
)
export function QuickReadRecoverySpace(props: { accountId: string; onSpaceAvailable: () => void }) {
  return (
    <Suspense fallback={null}>
      <QuickReadCopies {...props} />
    </Suspense>
  )
}
