import { type RefObject } from 'react'
import { useI18n } from '../i18n'
import { Link } from 'react-router-dom'
import { AlertTriangle, Check, CheckCircle2 } from 'lucide-react'
import type { ScannerAssistantSnapshot } from '../scanner/runtime'
import type { ScannerAccounts } from './ScannerAccountHydrationGate'
import { playerResultMessage } from './scannerAssistantStatePresentation'
import { PrepareChecklist } from './ScannerPrepareChecklist'
import { ScannerTargetAccountPicker } from './ScannerTargetAccountPicker'

export function ScannerPrepareSection({
  showPreparation,
  fallbackJson,
  showImportComplete,
  importedThisVisit,
  completedImportCount,
  selectedAccount,
  stageHeadingRef,
  onReturnToTargetSelection,
  actionFeedback,
  snapshot,
  diagnosticFeedback,
  undoAction,
  completionRecap,
  restartingAfterCompletedResult,
  preparingNewScan,
  inlineImportOpen,
  presentedStateCopy,
  actionPending,
  targetReady,
  installer,
  accountDisclosure,
  accountMessage,
  accountState,
  effectiveSelectedAccountId,
  newAccountName,
  onSetSelectedAccountId,
  onSetNewAccountName,
  onCreateTargetAccount,
  canOpenInstalledHelper,
  onConnectOpenHelper,
  onConnectRetry,
  onRevokePairing,
  onStartBoundScan,
  taskOnly = false,
}: {
  showPreparation: boolean
  fallbackJson: React.ReactNode
  showImportComplete: boolean
  importedThisVisit: boolean
  completedImportCount: number | null
  selectedAccount: ScannerAccounts['accounts'][number] | undefined
  stageHeadingRef: RefObject<HTMLHeadingElement | null>
  onReturnToTargetSelection: () => void
  actionFeedback: string | null
  snapshot: ScannerAssistantSnapshot
  diagnosticFeedback?: React.ReactNode
  undoAction?: React.ReactNode
  completionRecap?: React.ReactNode
  restartingAfterCompletedResult: boolean
  preparingNewScan: boolean
  inlineImportOpen: boolean
  presentedStateCopy: { eyebrow: string; title: string; body: string }
  actionPending: boolean
  targetReady: boolean
  installer: React.ReactNode
  accountDisclosure: React.ReactNode
  accountMessage: string
  accountState: ScannerAccounts
  effectiveSelectedAccountId: string
  newAccountName: string
  onSetSelectedAccountId: (id: string) => void
  onSetNewAccountName: (name: string) => void
  onCreateTargetAccount: () => void
  canOpenInstalledHelper: boolean
  onConnectOpenHelper: () => void
  onConnectRetry: () => void
  onRevokePairing: () => void
  onStartBoundScan: () => void
  taskOnly?: boolean
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const newAccountControls = (
    <div className="scanner-target-account__create">
      <label>
        <span id="scanner-target-account-heading">{isEn ? 'New account name' : '新账户名称'}</span>
        <input
          className="scanner-input"
          aria-label={isEn ? 'New account name' : '新账户名称'}
          maxLength={40}
          value={newAccountName}
          onChange={(event) => onSetNewAccountName(event.target.value)}
          placeholder={isEn ? 'e.g. My main account' : '例如：我的主账号'}
        />
      </label>
      <button
        className="button button--quiet"
        type="button"
        disabled={!newAccountName.trim()}
        onClick={onCreateTargetAccount}
      >
        {snapshot.state === 'completed' && !restartingAfterCompletedResult
          ? isEn
            ? 'Create account and continue review'
            : '创建账户并继续检查'
          : isEn
            ? 'Create account for this scan'
            : '创建并用于本次扫描'}
      </button>
    </div>
  )

  return (
    <>
      {showImportComplete ? (
        <section
          className="scanner-import-complete"
          aria-label={isEn ? 'Imported scan result' : '已导入扫描结果'}
        >
          <div className="scanner-task__completion" role="status" aria-live="polite">
            <CheckCircle2 aria-hidden="true" size={20} />
            <div>
              <h2 id="scanner-stage-heading" ref={stageHeadingRef} tabIndex={-1}>
                {taskOnly
                  ? isEn
                    ? 'Import complete'
                    : '导入完成'
                  : importedThisVisit
                    ? isEn
                      ? 'Drive Discs imported into the current account'
                      : '驱动盘已进入当前账户'
                    : isEn
                      ? 'Previous import complete'
                      : '上次导入已完成'}
              </h2>
              <p className="scanner-task__completion-detail">
                {isEn ? (
                  <>
                    <strong>Drive Discs updated: {completedImportCount}</strong>
                    {selectedAccount?.displayName
                      ? ` in “${selectedAccount.displayName}”.`
                      : ' in the current account.'}
                  </>
                ) : (
                  <>
                    <strong>{completedImportCount} 张驱动盘</strong>已更新至
                    {selectedAccount?.displayName ? `“${selectedAccount.displayName}”` : '当前账户'}
                  </>
                )}
              </p>
            </div>
          </div>
          {completionRecap}
          <div className="scanner-import-complete__next">
            <Link className="button button--primary scanner-web__primary-action" to="/assets/discs">
              {isEn ? 'View Drive Discs' : '查看驱动盘'}
            </Link>
            <button
              className="button button--quiet"
              type="button"
              onClick={onReturnToTargetSelection}
            >
              {isEn ? 'Scan again' : '重新扫描'}
            </button>
            {undoAction}
            {diagnosticFeedback}
          </div>
        </section>
      ) : null}
      {actionFeedback ? (
        <p className="scanner-task__feedback is-error" role="alert" aria-live="polite">
          {playerResultMessage(actionFeedback, locale)}
        </p>
      ) : null}
      {!showImportComplete &&
      !inlineImportOpen &&
      ((!taskOnly && ['scanning', 'completed'].includes(snapshot.state)) ||
        (taskOnly &&
          ['checking', 'awaiting_elevation', 'paused', 'connection_failed'].includes(
            snapshot.state,
          ))) &&
      !restartingAfterCompletedResult &&
      !preparingNewScan ? (
        <div className="scanner-task__state-copy">
          <h2 id="scanner-stage-heading" ref={stageHeadingRef} tabIndex={-1}>
            {presentedStateCopy.title}
          </h2>
          <p>{presentedStateCopy.body}</p>
          {taskOnly && snapshot.state === 'connection_failed' ? (
            <button
              className="button button--primary scanner-web__primary-action"
              type="button"
              disabled={actionPending}
              onClick={onReturnToTargetSelection}
            >
              {isEn ? 'Back to preparation' : '返回准备步骤'}
            </button>
          ) : null}
        </div>
      ) : null}

      {taskOnly && snapshot.state === 'connection_failed' && diagnosticFeedback}

      {!taskOnly && showPreparation ? (
        <PrepareChecklist
          fallbackJson={fallbackJson}
          snapshot={snapshot}
          diagnosticFeedback={diagnosticFeedback}
          actionPending={actionPending}
          eyebrow={presentedStateCopy.eyebrow}
          title={presentedStateCopy.title}
          body={presentedStateCopy.body}
          headingRef={stageHeadingRef}
          targetReady={targetReady}
          installer={installer}
          accountDisclosure={
            accountDisclosure || accountMessage ? (
              <>
                {accountDisclosure}
                {accountMessage ? (
                  <p role={targetReady ? 'status' : 'alert'} aria-live="polite">
                    {playerResultMessage(accountMessage, locale)}
                  </p>
                ) : null}
              </>
            ) : null
          }
          targetPanel={
            <li
              className={`scanner-target-account is-${targetReady ? 'ready' : 'blocked'}`}
              aria-labelledby="scanner-target-account-heading"
            >
              <span className="scanner-prepare__check-icon" aria-hidden="true">
                {targetReady ? <Check size={16} strokeWidth={3} /> : <AlertTriangle size={16} />}
              </span>
              <div className="scanner-target-account__content">
                {accountState?.accounts.length ? (
                  <>
                    <ScannerTargetAccountPicker
                      accounts={accountState.accounts.map((account) => ({
                        id: account.id,
                        displayName: account.displayName,
                        discCount: accountState.discCounts.get(account.id) ?? 0,
                      }))}
                      selectedAccountId={effectiveSelectedAccountId}
                      onSelect={(accountId) => onSetSelectedAccountId(accountId)}
                    />
                    {newAccountControls}
                  </>
                ) : (
                  newAccountControls
                )}
              </div>
            </li>
          }
          onRecover={canOpenInstalledHelper ? onConnectOpenHelper : undefined}
          onReconnect={onConnectRetry}
          onRevoke={onRevokePairing}
          onStart={onStartBoundScan}
        />
      ) : null}
    </>
  )
}
