import type { ReactNode } from 'react'
import { AlertTriangle, CircleStop } from 'lucide-react'
import { StatusBanner } from '../components/ui/StatusBanner'
import { useI18n } from '../i18n'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import type { ScannerTargetAccountBinding } from '../scanner/targetAccountBinding'
import { ScannerProgress } from './ScannerProgress'

export function ScannerScanningSection({
  targetBinding,
  frozenTargetIssue,
  snapshot,
  diagnosticFeedback,
  onReturnToTargetSelection,
  onSafeStop,
}: {
  targetBinding: ScannerTargetAccountBinding | null
  frozenTargetIssue: { title: string; message: string } | null
  snapshot: ScannerAssistantSnapshot
  diagnosticFeedback?: ReactNode
  onReturnToTargetSelection: () => void
  onSafeStop: () => void
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  return (
    <>
      {targetBinding ? (
        <p className="scanner-target-account__frozen" role="status">
          {isEn ? 'Target account: ' : '目标账户：'}
          {targetBinding.displayName}
        </p>
      ) : (
        <p className="danger-note" role="alert">
          {isEn
            ? 'This scan has no receiving account. You must select one before importing.'
            : '本次扫描缺少目标账户绑定；结果不会导入到账户。'}
        </p>
      )}
      {frozenTargetIssue ? (
        <StatusBanner
          className="scanner-target-mismatch"
          tone="error"
          title={frozenTargetIssue.title}
          action={
            <button
              className="button button--quiet"
              type="button"
              onClick={onReturnToTargetSelection}
            >
              {isEn ? 'Return to preparation and select an account' : '返回准备步骤重新选择'}
            </button>
          }
        >
          <p>{frozenTargetIssue.message}</p>
        </StatusBanner>
      ) : null}
      <div className="scanner-web__interaction-lock" role="alert">
        <AlertTriangle aria-hidden="true" size={20} />
        <p>
          {isEn
            ? 'Keep the game open and in the foreground while the scan runs.'
            : '扫描期间请不要操作、切换或最小化游戏。'}
        </p>
      </div>
      {frozenTargetIssue ? (
        <p role="status">
          {isEn ? (
            `${snapshot.progress?.processed == null ? 'The processed count is not yet available.' : `Discs processed: ${snapshot.progress.processed}.`} Confirm the receiving account before importing.`
          ) : (
            <>
              {snapshot.progress?.processed == null
                ? '处理数量待确认'
                : `已处理 ${snapshot.progress.processed} 张`}
              ；当前账户归属未通过检查，结果不会直接导入。
            </>
          )}
        </p>
      ) : (
        <ScannerProgress snapshot={snapshot} />
      )}
      <div className="scanner-web__scan-actions">
        <button className="button button--quiet" type="button" onClick={onSafeStop}>
          <CircleStop aria-hidden="true" size={17} />
          {isEn ? 'Stop this scan' : '停止本次扫描'}
        </button>
        {diagnosticFeedback}
        <small>
          {isEn
            ? 'You can start a new scan after stopping. Partial results are kept out of the account inventory.'
            : '停止后不会导入，可重新扫描。'}
        </small>
      </div>
    </>
  )
}
