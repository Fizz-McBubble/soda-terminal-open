import { ArchiveRestore, HardDriveDownload, UserRoundCog } from 'lucide-react'
import { assetOperationErrorMessage } from '../../../application/assetOperationPresentation'
import { BackupInspectionError } from '../../../accounts/backupValidationMessage'
import { useI18n } from '../../../i18n'
import './asset-dialog.css'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { classifyLocalDataFile } from '../../../application/localDataFile'
import { readBackupInput, BackupReadError } from '../../../application/readBackupInput'
import type { AssetGoldenProps, BackupPreview } from './types'
import { SelectMenu } from './SelectMenu'
import { JsonFileDropTarget } from '../../JsonFileDropTarget'
import { JsonFilePicker } from '../../JsonFilePicker'
import './account-file-drop.css'
import { RestoreRecoveryCopies } from '../../dataCenter/RestoreRecoveryCopies'
import { AccountDeleteDialog, AccountRenameDialog } from './AccountWorkspaceDialogs'
import { AccountRestoreDialog } from './AccountRestoreDialog'

export function AccountWorkspace({ props }: { props: AssetGoldenProps }) {
  const { t } = useI18n()
  const backupSectionRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const locateBackup = () => {
      if (window.location.hash !== '#restore-backup' || document.querySelector('dialog[open]'))
        return
      backupSectionRef.current?.scrollIntoView({ block: 'start' })
      openerRef.current?.focus({ preventScroll: true })
    }
    const frame = window.requestAnimationFrame(locateBackup)
    window.addEventListener('hashchange', locateBackup)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('hashchange', locateBackup)
    }
  }, [])
  const dialogRef = useRef<HTMLDialogElement>(null)
  const deleteDialogRef = useRef<HTMLDialogElement>(null)
  const renameDialogRef = useRef<HTMLDialogElement>(null)
  const renameOpenerRef = useRef<HTMLButtonElement | null>(null)
  const renamePendingRef = useRef(false)
  const openerRef = useRef<HTMLButtonElement>(null)
  const restoreCancelRef = useRef<HTMLButtonElement>(null)
  const deleteOpenerRef = useRef<HTMLButtonElement | null>(null)
  const inspection = useRef<AbortController | null>(null)
  const [inspecting, setInspecting] = useState(false)
  useEffect(() => () => inspection.current?.abort(), [props.accountId])
  const [preview, setPreview] = useState<BackupPreview | null>(null)
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; displayName: string } | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [renameTarget, setRenameTarget] = useState<{ id: string; displayName: string } | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [renameDialogOpen, setRenameDialogOpen] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [renameError, setRenameError] = useState<string | null>(null)
  const [restoring, setRestoring] = useState(false)
  const restorePendingRef = useRef(false)
  const [operationError, setOperationError] = useState<string | null>(null)
  const [backupOperation, setBackupOperation] = useState<{
    accountId: string
    status: 'idle' | 'exporting' | 'success'
    error?: string
  }>({ accountId: props.accountId, status: 'idle' })
  const [switchError, setSwitchError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const hasAccount = props.accountId !== 'no-account'
  const ownedAgents = props.roster.agents.filter((item) => item.owned).length
  const backupState =
    backupOperation.accountId === props.accountId ? backupOperation.status : 'idle'
  useEffect(() => {
    const dialog = dialogRef.current
    const focus = () => openerRef.current?.focus()
    dialog?.addEventListener('close', focus)
    return () => dialog?.removeEventListener('close', focus)
  }, [])
  useEffect(() => {
    if (restoreDialogOpen) restoreCancelRef.current?.focus()
  }, [restoreDialogOpen])
  const openRestoreDialog = () => {
    if (typeof dialogRef.current?.showModal === 'function') {
      dialogRef.current.showModal()
      restoreCancelRef.current?.focus()
    } else setRestoreDialogOpen(true)
  }
  const choose = async (file: File) => {
    inspection.current?.abort()
    const reader = new AbortController()
    inspection.current = reader
    setInspecting(true)
    setPreview(null)
    setOperationError(null)
    try {
      const input = await readBackupInput(file, reader.signal)
      const kind = classifyLocalDataFile(input)
      if (props.onOpenScanFile && kind && kind !== 'account-backup') {
        props.onOpenScanFile(file)
        return
      }
      const next = await props.onInspectBackup(file, input)
      if (reader.signal.aborted) return
      setPreview(next)
      openRestoreDialog()
    } catch (error) {
      if (reader.signal.aborted) return
      if (error instanceof BackupReadError) {
        setOperationError(
          error.issue === 'invalid'
            ? t('account.error.invalidBackupJson')
            : error.issue === 'file_too_large'
              ? t('account.error.fileTooLarge')
              : error.issue === 'asset_snapshot_too_large'
                ? t('account.error.quickReadTooLarge')
                : t('account.error.inspectBackup'),
        )
        return
      }
      setOperationError(
        error instanceof BackupInspectionError
          ? error.message
          : assetOperationErrorMessage(error, t('account.error.inspectBackup')),
      )
    } finally {
      if (inspection.current === reader) setInspecting(false)
    }
  }
  const receiveBackup = useEffectEvent((file: File) => {
    void choose(file)
    props.onIncomingBackupHandled?.()
  })
  useEffect(() => {
    const file = props.incomingBackupFile
    if (!file) return
    let active = true
    // Deliver the transferred selection after mounting; a cancelled mount must not inspect it.
    queueMicrotask(() => {
      if (active) receiveBackup(file)
    })
    return () => {
      active = false
    }
  }, [props.incomingBackupFile])
  const closeRestoreDialog = () => {
    inspection.current?.abort()
    setPreview(null)
    setInspecting(false)
    if (typeof dialogRef.current?.close === 'function') dialogRef.current.close()
    else {
      setRestoreDialogOpen(false)
      openerRef.current?.focus()
    }
  }
  const openDeleteDialog = (
    account: { id: string; displayName: string },
    opener: HTMLButtonElement,
  ) => {
    deleteOpenerRef.current = opener
    setDeleteError(null)
    setDeleteTarget(account)
    if (typeof deleteDialogRef.current?.showModal === 'function') {
      deleteDialogRef.current.showModal()
    } else {
      setDeleteDialogOpen(true)
    }
  }
  const closeDeleteDialog = () => {
    if (typeof deleteDialogRef.current?.close === 'function') deleteDialogRef.current.close()
    else setDeleteDialogOpen(false)
    setDeleteTarget(null)
    setDeleteError(null)
    window.requestAnimationFrame(() => deleteOpenerRef.current?.focus())
  }
  const closeRenameDialog = () => {
    if (renamePendingRef.current) return
    if (typeof renameDialogRef.current?.close === 'function') renameDialogRef.current.close()
    setRenameDialogOpen(false)
    setRenameTarget(null)
    renameOpenerRef.current?.focus()
  }
  const saveRename = async () => {
    if (!renameTarget || renamePendingRef.current) return
    const displayName = renameValue.trim()
    if (!displayName) {
      setRenameError(t('account.error.renameEmpty'))
      return
    }
    renamePendingRef.current = true
    setRenaming(true)
    setRenameError(null)
    try {
      await props.onRenameAccount(renameTarget.id, displayName)
      renamePendingRef.current = false
      closeRenameDialog()
    } catch (error) {
      setRenameError(assetOperationErrorMessage(error, t('account.error.renameFailed')))
    } finally {
      renamePendingRef.current = false
      setRenaming(false)
    }
  }
  return (
    <>
      <section className="account-overview account-flow">
        <header className="account-source">
          <div>
            <span className="kicker">{t('account.header.kicker')}</span>
            <h1>{props.accountName}</h1>
          </div>
          {hasAccount ? (
            <dl>
              <div>
                <dt>{t('account.header.sourceLabel')}</dt>
                <dd>{t('account.header.sourceLocal')}</dd>
              </div>
            </dl>
          ) : (
            <p>{t('account.header.noAccountHint')}</p>
          )}
        </header>
        <aside className="account-sidebar" aria-label={t('account.sidebar.aria')}>
          {props.accountOptions.length ? (
            <section className="account-switcher" aria-labelledby="account-switcher-title">
              <h2 id="account-switcher-title">{t('account.switcher.title')}</h2>
              <SelectMenu
                label={t('account.switcher.label')}
                value={props.accountId}
                options={props.accountOptions.map((account) => ({
                  value: account.id,
                  label: account.displayName,
                }))}
                onChange={(accountId) => {
                  setSwitchError(null)
                  void Promise.resolve(props.onSelectAccount(accountId)).catch((error) =>
                    setSwitchError(
                      assetOperationErrorMessage(error, t('account.error.switchFailed')),
                    ),
                  )
                }}
              />
              {switchError ? (
                <p className="r6-message" role="alert">
                  {switchError}
                </p>
              ) : null}
            </section>
          ) : null}
          <section className="account-management" aria-labelledby="account-management-title">
            <header className="account-management__header">
              <h2 id="account-management-title">
                <UserRoundCog aria-hidden="true" size={19} />
                {t('account.management.title')}
              </h2>
              <button
                className="primary"
                type="button"
                onClick={() => props.onPrimaryNavigate('/system/scanner')}
              >
                {t('account.management.create')}
              </button>
            </header>
            {props.accountOptions.length ? (
              <ul className="account-management-list" aria-label={t('account.management.listAria')}>
                {props.accountOptions.map((account) => (
                  <li key={account.id}>
                    <span>
                      <strong>{account.displayName}</strong>
                      <small>
                        {account.id === props.accountId
                          ? t('account.management.currentBadge')
                          : t('account.management.localBadge')}
                      </small>
                    </span>
                    <div className="account-management-actions">
                      <button
                        className="quiet"
                        type="button"
                        onClick={(event) => {
                          renameOpenerRef.current = event.currentTarget
                          setRenameTarget(account)
                          setRenameValue(account.displayName)
                          setRenameError(null)
                          if (typeof renameDialogRef.current?.showModal === 'function') {
                            renameDialogRef.current.showModal()
                          } else setRenameDialogOpen(true)
                        }}
                      >
                        {t('account.management.rename')}
                      </button>
                      <button
                        className="danger"
                        type="button"
                        onClick={(event) => openDeleteDialog(account, event.currentTarget)}
                      >
                        {t('account.management.delete')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="account-empty-note">{t('account.management.empty')}</p>
            )}
          </section>
        </aside>
        <div className="account-main">
          {hasAccount ? (
            <section className="account-range" aria-labelledby="range-title">
              <div>
                <h2 id="range-title">{t('account.range.title')}</h2>
              </div>
              <dl className="range-facts">
                <div>
                  <dt>{t('account.range.ownedAgents')}</dt>
                  <dd>{t('account.range.ownedAgentsCount', { count: ownedAgents })}</dd>
                </div>
                <div>
                  <dt>{t('account.range.recordedDiscs')}</dt>
                  <dd>{t('account.range.recordedDiscsCount', { count: props.discCount ?? props.discs.length })}</dd>
                </div>
              </dl>
            </section>
          ) : null}
          {hasAccount ? (
            <section className="backup-create">
              <div>
                <span className="kicker">{t('account.backup.kicker')}</span>
                <h2>
                  <HardDriveDownload aria-hidden="true" size={20} />
                  {t('account.backup.title')}
                </h2>
                <p>{t('account.backup.desc')}</p>
              </div>
              <button
                className="primary"
                aria-busy={backupState === 'exporting' || undefined}
                disabled={backupState === 'exporting'}
                onClick={() => {
                  const exportingAccountId = props.accountId
                  setBackupOperation({ accountId: exportingAccountId, status: 'exporting' })
                  void props
                    .onCreateBackup()
                    .then(() =>
                      setBackupOperation((current) =>
                        current.accountId === exportingAccountId
                          ? { accountId: exportingAccountId, status: 'success' }
                          : current,
                      ),
                    )
                    .catch((error) => {
                      setBackupOperation((current) =>
                        current.accountId === exportingAccountId
                          ? {
                              accountId: exportingAccountId,
                              status: 'idle',
                              error: assetOperationErrorMessage(
                                error,
                                t('account.error.exportFailed'),
                              ),
                            }
                          : current,
                      )
                    })
                }}
              >
                {backupState === 'exporting'
                  ? t('account.backup.exporting')
                  : t('account.backup.export')}
              </button>
              {backupState === 'success' ? (
                <p className="account-action-feedback" role="status">
                  {t('account.backup.success')}
                </p>
              ) : null}
              {backupOperation.accountId === props.accountId && backupOperation.error ? (
                <p className="r6-message" role="alert">
                  {backupOperation.error}
                </p>
              ) : null}
            </section>
          ) : null}
          <JsonFileDropTarget
            className="backup-history"
            id="restore-backup"
            ref={backupSectionRef}
            aria-label={t('account.restore.dropAria')}
            disabled={restoring || Boolean(preview)}
            onFile={choose}
            onRejected={setOperationError}
          >
            <header>
              <div>
                <span className="kicker">{t('account.restore.kicker')}</span>
                <h2>
                  <ArchiveRestore aria-hidden="true" size={20} />
                  {t('account.restore.title')}
                </h2>
              </div>
              <RestoreRecoveryCopies accountId={hasAccount ? props.accountId : undefined} />
            </header>
            <JsonFilePicker
              buttonRef={openerRef}
              disabled={restoring}
              checking={inspecting}
              onFile={choose}
            />
            {operationError && !preview ? (
              <p className="r6-message" role="alert">
                {operationError}
              </p>
            ) : null}
          </JsonFileDropTarget>
          {props.onRestoreAcceptanceAccount ? (
            <section className="acceptance-recovery" aria-labelledby="acceptance-recovery-title">
              <div>
                <span className="kicker">{t('account.acceptance.kicker')}</span>
                <h2 id="acceptance-recovery-title">{t('account.acceptance.title')}</h2>
                <p>{t('account.acceptance.desc')}</p>
              </div>
              <button
                className="primary"
                type="button"
                onClick={() => void props.onRestoreAcceptanceAccount?.()}
              >
                {t('account.acceptance.button')}
              </button>
            </section>
          ) : null}
        </div>
      </section>
      <AccountRenameDialog
        dialogRef={renameDialogRef}
        open={renameDialogOpen}
        pendingRef={renamePendingRef}
        value={renameValue}
        renaming={renaming}
        error={renameError}
        onClose={closeRenameDialog}
        onChangeValue={(val) => {
          setRenameValue(val)
          setRenameError(null)
        }}
        onSave={() => void saveRename()}
      />
      <AccountRestoreDialog
        dialogRef={dialogRef}
        open={restoreDialogOpen}
        restoring={restoring}
        restorePendingRef={restorePendingRef}
        preview={preview}
        operationError={operationError}
        restoreCancelRef={restoreCancelRef}
        onClose={closeRestoreDialog}
        onNativeClose={() => setRestoreDialogOpen(false)}
        onPreviewChange={setPreview}
        onConfirmRestore={() => {
          if (!preview || restorePendingRef.current) return
          restorePendingRef.current = true
          const inspected = inspection.current
          const beforeCommit = () => {
            if (!inspected || inspected.signal.aborted || inspected !== inspection.current)
              throw new BackupInspectionError(t('account.error.restoreStale'))
          }
          setOperationError(null)
          setRestoring(true)
          void props
            .onRestore(preview, beforeCommit)
            .then(closeRestoreDialog)
            .catch((error) =>
              setOperationError(
                error instanceof BackupInspectionError
                  ? error.message
                  : assetOperationErrorMessage(error, t('account.error.restoreFailed')),
              ),
            )
            .finally(() => {
              restorePendingRef.current = false
              setRestoring(false)
            })
        }}
      />
      <AccountDeleteDialog
        dialogRef={deleteDialogRef}
        open={deleteDialogOpen}
        deleting={deleting}
        error={deleteError}
        deleteTarget={deleteTarget}
        onClose={closeDeleteDialog}
        onConfirmDelete={() => {
          if (!deleteTarget) return
          setDeleteError(null)
          setDeleting(true)
          void props
            .onDeleteAccount(deleteTarget.id)
            .then((deleted) => {
              if (deleted) closeDeleteDialog()
              else setDeleteError(t('account.error.deleteRetry'))
            })
            .catch((error) =>
              setDeleteError(assetOperationErrorMessage(error, t('account.error.deleteUnchanged'))),
            )
            .finally(() => setDeleting(false))
        }}
      />
    </>
  )
}
