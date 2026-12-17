import { ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { useI18n } from '../i18n'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import type { useScannerTargetBinding } from './useScannerTargetBinding'
import { FormalDiscImportPage } from './FormalDiscImportPage'
import type { ScannerAccounts } from './ScannerAccountHydrationGate'
import type { HandoffState } from './scannerAssistantPresentation'
import { playerResultMessage } from './scannerAssistantStatePresentation'
import { ScannerDiscardDraftDialog } from './ScannerDiscardDraftDialog'
import { ScannerTargetAccountPicker } from './ScannerTargetAccountPicker'
import type { ImportIncrementalRecap } from '../application/importIncrementalRecap'

export function ScannerHandoffSection({
  inlineImportOpen,
  snapshot,
  accountState,
  selectedAccount,
  effectiveSelectedAccountId,
  frozenTargetValidation,
  resultEligibleForFormalReview,
  completedBindingIssue,
  scanIdentityEvidence,
  currentReceivingAccountName,
  resultSummary,
  newAccountName,
  onSetNewAccountName,
  onCreateTargetAccount,
  handoffState,
  diagnosticFeedback,
  onImportError,
  discardDraftConfirmationOpen,
  onSelectAccountId,
  onReturnToTargetSelection,
  onImportSuccess,
  onHandOffResult,
  onExportResult,
  onBindCompletedResult,
  onSetDiscardDraftConfirmationOpen,
  onDiscardIncompleteDraftAndRetry,
  onRepairCompletedBatchAndRetry,
  sharedTargetSelection = false,
}: {
  inlineImportOpen: boolean
  snapshot: ScannerAssistantSnapshot
  accountState: ScannerAccounts
  selectedAccount: ScannerAccounts['accounts'][number] | undefined
  effectiveSelectedAccountId: string
  frozenTargetValidation: ReturnType<
    typeof useScannerTargetBinding
  >['binding']['frozenTargetValidation']
  resultEligibleForFormalReview: boolean
  completedBindingIssue: { title: string; message: string } | null
  scanIdentityEvidence: { source: string; value: string }
  currentReceivingAccountName: string
  resultSummary: React.ReactNode
  newAccountName?: string
  onSetNewAccountName?: (name: string) => void
  onCreateTargetAccount?: () => void
  handoffState: HandoffState
  diagnosticFeedback?: React.ReactNode
  onImportError?: (issueCode: 'scan_import_failed' | 'scan_file_invalid', message: string) => void
  discardDraftConfirmationOpen: boolean
  onSelectAccountId: (id: string) => void
  onReturnToTargetSelection: () => void
  onImportSuccess: (imported: number, recap?: ImportIncrementalRecap) => void
  onHandOffResult: () => void
  onExportResult?: () => void
  onBindCompletedResult: () => void
  onSetDiscardDraftConfirmationOpen: (open: boolean) => void
  onDiscardIncompleteDraftAndRetry: () => void
  onRepairCompletedBatchAndRetry: () => void
  sharedTargetSelection?: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const discardTriggerRef = useRef<HTMLButtonElement>(null)
  // A completed transport state alone does not prove a complete, importable result.
  if (
    snapshot.state === 'completed' &&
    (!snapshot.summary || snapshot.summary.resultStatus === 'blocked_import')
  )
    return (
      <section
        className="scanner-completed-review"
        aria-label={isEn ? 'Completed scan result' : '已完成扫描结果'}
      >
        {snapshot.summary && resultSummary}
        <p role="alert">
          {snapshot.summary
            ? isEn
              ? 'This result cannot be imported safely. Run a new scan.'
              : '本次结果无法安全导入，请重新扫描。'
            : isEn
              ? 'The result summary is missing. The saved result is retained, but there is not enough information to import it.'
              : '结果摘要缺失，无法确认可导入范围。原结果保留，当前不能导入。'}
        </p>
        <div className="scanner-result-ready__actions">
          {onExportResult && (
            <button
              type="button"
              className="button button--quiet"
              onClick={onExportResult}
              disabled={handoffState.status === 'working'}
            >
              {isEn ? 'Export' : '导出'}
            </button>
          )}
          <button
            type="button"
            className="button button--quiet"
            onClick={onReturnToTargetSelection}
          >
            {snapshot.summary
              ? isEn
                ? 'Back to preparation'
                : '返回准备步骤'
              : isEn
                ? 'Discard'
                : '放弃'}
          </button>
          {diagnosticFeedback}
        </div>
      </section>
    )
  const canReloadIncompleteDraft =
    handoffState.status === 'error' && handoffState.message.includes('不完整的同源识别结果')
  const canRepairImportedDraft =
    handoffState.status === 'error' && handoffState.message.includes('不完整扫描草稿包含已导入记录')
  return (
    <div className="scanner-web__handoff">
      {handoffState.status === 'error' && !inlineImportOpen && (
        <p className="danger-note" role="alert">
          {playerResultMessage(handoffState.message, locale)}
        </p>
      )}
      {inlineImportOpen ? (
        <FormalDiscImportPage
          embedded
          compact
          scannerSnapshot={snapshot}
          secondaryAction={
            <>
              {onExportResult && (
                <button
                  className="button button--quiet"
                  type="button"
                  disabled={handoffState.status === 'working'}
                  onClick={onExportResult}
                >
                  {isEn ? 'Export' : '导出'}
                </button>
              )}
              <button
                className="button button--quiet"
                type="button"
                onClick={onReturnToTargetSelection}
              >
                {sharedTargetSelection
                  ? isEn
                    ? 'Discard'
                    : '放弃'
                  : isEn
                    ? 'Back to preparation and scan again'
                    : '返回准备，重新扫描'}
              </button>
            </>
          }
          diagnosticFeedback={diagnosticFeedback}
          onImportSuccess={onImportSuccess}
          onError={onImportError}
        />
      ) : frozenTargetValidation.valid && resultEligibleForFormalReview ? (
        <section
          className="scanner-result-ready"
          aria-label={isEn ? 'Scan result and next steps' : '扫描结果与下一步'}
        >
          <div className="scanner-result-ready__facts">
            <div className="scanner-completed-account">
              <span>{isEn ? 'Import into: ' : '导入目标：'}</span>
              <strong title={frozenTargetValidation.binding.displayName}>
                {frozenTargetValidation.binding.displayName}
              </strong>
            </div>
            {sharedTargetSelection && snapshot.summary && !snapshot.summary.needsReview ? (
              <strong>
                {isEn
                  ? `S-Rank Drive Discs: ${snapshot.summary.uniqueRecords}`
                  : `${snapshot.summary.uniqueRecords} 张 S 级驱动盘`}
              </strong>
            ) : (
              resultSummary
            )}
          </div>
          <div className="scanner-result-ready__next">
            <div className="scanner-result-ready__actions">
              {!sharedTargetSelection ||
              snapshot.summary?.needsReview ||
              handoffState.status === 'error' ? (
                <button
                  className="button button--primary scanner-web__primary-action"
                  type="button"
                  disabled={handoffState.status === 'working'}
                  onClick={onHandOffResult}
                >
                  {handoffState.status === 'working'
                    ? isEn
                      ? 'Checking the result'
                      : '正在检查结果'
                    : snapshot.summary?.needsReview
                      ? isEn
                        ? 'Review flagged records'
                        : '检查需确认的记录'
                      : sharedTargetSelection
                        ? isEn
                          ? 'Check again'
                          : '重新检查'
                        : isEn
                          ? 'View scan result'
                          : '查看扫描结果'}
                  <ChevronRight aria-hidden="true" size={18} />
                </button>
              ) : (
                <p role="status">
                  {isEn
                    ? 'Checking the result. No data has been imported.'
                    : '正在检查结果；尚未导入。'}
                </p>
              )}
              <button
                className="button button--quiet"
                type="button"
                onClick={onReturnToTargetSelection}
              >
                {sharedTargetSelection
                  ? isEn
                    ? 'Discard'
                    : '放弃'
                  : handoffState.status === 'working'
                    ? isEn
                      ? 'Cancel read and return to preparation'
                      : '取消读取并返回准备'
                    : isEn
                      ? 'Discard this result and scan again'
                      : '放弃此结果并重新扫描'}
              </button>
              {diagnosticFeedback}
            </div>
            {!sharedTargetSelection && (
              <p>
                {isEn
                  ? 'Your inventory updates only after you confirm the import.'
                  : '确认导入前不会更新账户仓库。'}
              </p>
            )}
          </div>
        </section>
      ) : completedBindingIssue ? (
        <section
          className="scanner-target-review"
          role="alert"
          aria-labelledby="scanner-target-review-heading"
        >
          <h3 className="visually-hidden" id="scanner-target-review-heading">
            {completedBindingIssue.title}
          </h3>
          <p>{completedBindingIssue.message}</p>
          <dl
            className="scanner-account-evidence"
            aria-label={isEn ? 'Compare receiving accounts' : '账户归属比较'}
            role="group"
          >
            <div>
              <dt>{isEn ? 'Account selected for the scan' : '扫描时选择的账户'}</dt>
              <dd
                title={
                  isEn
                    ? `Account selected for the scan: ${scanIdentityEvidence.value}`
                    : `${scanIdentityEvidence.source}：${scanIdentityEvidence.value}`
                }
              >
                <strong>{scanIdentityEvidence.value}</strong>
              </dd>
            </div>
            <div>
              <dt>{isEn ? 'Current receiving account' : '当前接收账户'}</dt>
              <dd
                title={
                  isEn
                    ? `Current receiving account: ${currentReceivingAccountName}`
                    : `账户选择器当前指向：${currentReceivingAccountName}`
                }
              >
                <strong>{currentReceivingAccountName}</strong>
              </dd>
            </div>
          </dl>
          {!sharedTargetSelection && accountState?.accounts.length ? (
            <ScannerTargetAccountPicker
              accounts={accountState.accounts.map((account) => ({
                id: account.id,
                displayName: account.displayName,
                discCount: accountState.discCounts.get(account.id) ?? 0,
              }))}
              selectedAccountId={effectiveSelectedAccountId}
              onSelect={onSelectAccountId}
            />
          ) : null}
          {resultSummary}
          <div className="scanner-target-review__actions">
            <button
              className="button button--primary scanner-web__primary-action"
              type="button"
              disabled={!selectedAccount || handoffState.status === 'working'}
              onClick={onBindCompletedResult}
            >
              {handoffState.status === 'working'
                ? isEn
                  ? 'Preparing the result'
                  : '正在准备结果'
                : isEn
                  ? 'Review result for this account'
                  : '用此账户检查结果'}
              <ChevronRight aria-hidden="true" size={18} />
            </button>
            <button
              className="button button--quiet"
              type="button"
              onClick={onReturnToTargetSelection}
            >
              {sharedTargetSelection
                ? isEn
                  ? 'Discard'
                  : '放弃'
                : handoffState.status === 'working'
                  ? isEn
                    ? 'Cancel read and return to preparation'
                    : '取消读取并返回准备'
                  : isEn
                    ? 'Discard this result and scan again'
                    : '放弃此结果并重新扫描'}
            </button>
            {diagnosticFeedback}
          </div>
          <p className="scanner-target-review__footnote">
            {isEn
              ? 'Choose a receiving account for the saved result. This step only assigns the account and leaves the game and inventory untouched.'
              : '仅为已有扫描结果选择接收账户，不会重新扫描、启动游戏或改动账户仓库。'}
          </p>
        </section>
      ) : (
        <section
          className="scanner-completed-review"
          aria-label={isEn ? 'Completed scan result' : '已完成扫描结果'}
        >
          {sharedTargetSelection ? (
            !selectedAccount && (
              <p>
                {isEn
                  ? 'Create or select a receiving account at the top of the page before reviewing.'
                  : '请先在页面顶部创建或选择目标账户，再继续检查。'}
              </p>
            )
          ) : accountState?.accounts.length ? (
            <ScannerTargetAccountPicker
              accounts={accountState.accounts.map((account) => ({
                id: account.id,
                displayName: account.displayName,
                discCount: accountState.discCounts.get(account.id) ?? 0,
              }))}
              selectedAccountId={effectiveSelectedAccountId}
              onSelect={onSelectAccountId}
            />
          ) : (
            <div className="scanner-completed-account-setup">
              <p>
                {isEn
                  ? 'Create a local Soda account to review this result.'
                  : '本次扫描结果尚未绑定账户。请先创建本机 Soda 账户，再继续检查。'}
              </p>
              <div className="scanner-target-account__create">
                <label>
                  <span id="scanner-target-account-heading">
                    {isEn ? 'New account name' : '新账户名称'}
                  </span>
                  <input
                    className="scanner-input"
                    aria-label={isEn ? 'New account name' : '新账户名称'}
                    maxLength={40}
                    value={newAccountName ?? ''}
                    onChange={(event) => onSetNewAccountName?.(event.target.value)}
                    placeholder={isEn ? 'e.g. My main account' : '例如：我的主账号'}
                  />
                </label>
                <button
                  className="button button--quiet"
                  type="button"
                  disabled={!newAccountName?.trim()}
                  onClick={onCreateTargetAccount}
                >
                  {isEn ? 'Create account and continue review' : '创建账户并继续检查'}
                </button>
              </div>
            </div>
          )}
          {resultSummary}
          <div className="scanner-result-ready__actions">
            <button
              className="button button--primary scanner-web__primary-action"
              type="button"
              disabled={!selectedAccount || handoffState.status === 'working'}
              onClick={onBindCompletedResult}
            >
              {isEn ? 'Review result for this account' : '用此账户检查结果'}
              <ChevronRight aria-hidden="true" size={18} />
            </button>
            <button
              className="button button--quiet"
              type="button"
              onClick={onReturnToTargetSelection}
            >
              {sharedTargetSelection
                ? isEn
                  ? 'Discard'
                  : '放弃'
                : handoffState.status === 'working'
                  ? isEn
                    ? 'Cancel read and return to preparation'
                    : '取消读取并返回准备'
                  : isEn
                    ? 'Discard this result and scan again'
                    : '放弃此结果并重新扫描'}
            </button>

            {diagnosticFeedback}
          </div>
        </section>
      )}
      {handoffState.status === 'working' ? (
        <p role="status" aria-live="polite">
          {playerResultMessage(handoffState.message, locale)}
        </p>
      ) : null}
      {(canReloadIncompleteDraft || canRepairImportedDraft) && (
        <div className="scanner-handoff__recovery-actions">
          {canReloadIncompleteDraft ? (
            <>
              <button
                ref={discardTriggerRef}
                className="button button--quiet"
                type="button"
                onClick={() => onSetDiscardDraftConfirmationOpen(true)}
              >
                {isEn ? 'Read the scan result again' : '重新读取扫描结果'}
              </button>
              <ScannerDiscardDraftDialog
                open={discardDraftConfirmationOpen}
                triggerRef={discardTriggerRef}
                targetDisplayName={
                  frozenTargetValidation.valid
                    ? frozenTargetValidation.binding.displayName
                    : isEn
                      ? 'the current account'
                      : '当前账户'
                }
                onCancel={() => onSetDiscardDraftConfirmationOpen(false)}
                onConfirm={onDiscardIncompleteDraftAndRetry}
              />
            </>
          ) : null}
          {canRepairImportedDraft ? (
            <button
              className="button button--quiet"
              type="button"
              onClick={onRepairCompletedBatchAndRetry}
            >
              {isEn ? 'Restore the result and continue' : '恢复结果状态并继续'}
            </button>
          ) : null}
        </div>
      )}
    </div>
  )
}
