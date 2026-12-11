import { assetOperationErrorMessage } from '../../application/assetOperationPresentation'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  createAccountBackup,
  createQuickReadBeforeBackup,
  getAccountBackupFilename,
} from '../../accounts/backup'
import {
  readRestoreRecoveryInventory,
  removeDamagedRestoreRecovery,
  removeSavedRestoreRecovery,
  restoreRecoveryLimit,
  type RestoreRecoveryDamageReason,
  type RestoreRecoverySafetyIssue,
} from '../../accounts/restoreRecovery'
import { removeSavedAssetQuickReadRecovery } from '../../assetQuickRead/accountImport'
import { contentHash } from '../../application/contentHash'
import { database } from '../../db/databaseCore'
import { downloadJson } from './dataCenterTypes'
import './restore-recovery.css'

function damageReasonLabel(reason: RestoreRecoveryDamageReason, isEn: boolean) {
  return {
    record_invalid: isEn ? 'Unrecognized record structure' : '记录结构无法识别',
    key_mismatch: isEn
      ? 'Record identity does not match its storage key'
      : '记录身份与存储键不一致',
    scope_invalid: isEn ? 'Missing backup scope' : '副本范围缺失',
    created_at_invalid: isEn ? 'Invalid creation date' : '创建时间无效',
    backup_missing: isEn ? 'Original backup data is missing' : '原始备份内容缺失',
    backup_hash_mismatch: isEn
      ? 'Original backup data failed verification'
      : '原始备份内容校验失败',
    record_not_json_safe: isEn
      ? 'The backup file cannot preserve the complete record'
      : '备份文件无法完整保留这条记录',
  }[reason]
}

function safetyIssueLabel(issue: RestoreRecoverySafetyIssue, isEn: boolean) {
  return {
    undefined_value: isEn ? 'an undefined value' : '未完整记录的内容',
    non_finite_number: isEn ? 'a non-finite number' : '无效数值',
    negative_zero: isEn ? 'negative zero' : '不受支持的数字格式',
    bigint: isEn ? 'an integer outside the supported range' : '超出备份支持范围的数字',
    unsupported_value: isEn ? 'an unsupported value type' : '不支持的值类型',
    cycle: isEn ? 'a circular reference' : '循环引用',
    sparse_array: isEn ? 'a sparse array' : '存在空缺的列表',
    map: isEn ? 'an unsupported map' : '不受支持的关联表格式',
    set: isEn ? 'an unsupported set' : '不受支持的集合格式',
    blob: isEn ? 'file data' : '无法直接保存的文件内容',
    array_buffer: isEn ? 'binary data' : '无法直接保存的二进制内容',
    typed_array: isEn ? 'an unsupported typed array' : '不受支持的数字列表格式',
    date: isEn ? 'an unconverted date' : '未转换的日期',
    regexp: isEn ? 'a regular expression' : '不受支持的匹配规则',
    non_plain_object: isEn ? 'a non-plain object' : '非普通对象',
  }[issue]
}

type RecoveryCopy = {
  key: string
  date: string | null
  scope: string
  hash: string | null
  backup: unknown
  kind: 'restore-valid' | 'restore-damaged' | 'quick-read'
  exportable: boolean
  damageReason?: RestoreRecoveryDamageReason
  safetyIssue?: RestoreRecoverySafetyIssue | null
}

function recoveryFilenameSuffix(key: string) {
  return key.slice(-8).replace(/^-+/, '') || 'record'
}

export function RestoreRecoveryCopies({ accountId }: { accountId?: string }) {
  const { t, locale } = useI18n()
  const isEn = locale === 'en'
  function displayScope(copy: RecoveryCopy) {
    if (copy.kind === 'quick-read') return isEn ? 'Quick Read for this account' : '当前账户资产快读'
    if (!copy.scope)
      return isEn ? 'Pre-restore backup (scope unavailable)' : '范围无法读取的恢复前备份'
    if (isEn && copy.scope === '全部账户保险库') return 'All-account vault'
    if (isEn && copy.scope === '旧版单账号资料') return 'Legacy single-account data'
    if (isEn && copy.scope.startsWith('账户“') && copy.scope.endsWith('”'))
      return `Account “${copy.scope.slice(3, -1)}”`
    return copy.scope
  }
  const [message, setMessage] = useState('')
  const [downloaded, setDownloaded] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] = useState<RecoveryCopy | null>(null)
  const [confirmationError, setConfirmationError] = useState('')
  const removalPending = useRef(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const confirmDialogRef = useRef<HTMLDialogElement>(null)
  const confirmCancelRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const confirmTitleId = useId()
  const confirmDescId = useId()
  const copies = useLiveQuery(
    async () => {
      const replacements: RecoveryCopy[] = (await readRestoreRecoveryInventory(database)).map(
        (entry) =>
          entry.status === 'valid'
            ? {
                key: entry.recovery.key,
                date: entry.recovery.createdAt,
                scope: entry.recovery.scope,
                hash: entry.recovery.backupHash,
                backup: entry.recovery.backup,
                kind: 'restore-valid',
                exportable: true,
              }
            : {
                key: entry.key,
                date: entry.createdAt,
                scope: entry.scope ?? '',
                hash: entry.recordHash,
                backup: entry.rawValue,
                kind: 'restore-damaged',
                exportable: entry.exportable,
                damageReason: entry.reason,
                safetyIssue: entry.safetyIssue,
              },
      )
      const quickReads: RecoveryCopy[] = accountId
        ? (await database.accountPreferences.where('accountId').equals(accountId).toArray())
            .filter((row) => /^asset-quick-read-recovery-[a-f0-9]{64}$/.test(row.key))
            .map((row) => ({
              key: row.key,
              date: row.updatedAt,
              scope: '',
              hash: contentHash(row.value),
              backup: row.value,
              kind: 'quick-read' as const,
              exportable: true,
            }))
        : []
      return [...replacements, ...quickReads]
    },
    [accountId],
    [],
  )
  useLayoutEffect(() => {
    if (!confirmTarget) return
    const modal = confirmDialogRef.current
    const previous = document.activeElement
    if (modal && !modal.open) {
      if (typeof modal.showModal === 'function') modal.showModal()
      else modal.setAttribute('open', '')
    }
    confirmCancelRef.current?.focus()
    return () => {
      if (modal?.open) modal.close?.()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [confirmTarget])
  const restoreCopies = copies.filter((copy) => copy.kind !== 'quick-read')
  const damagedCopies = restoreCopies.filter((copy) => copy.kind === 'restore-damaged')
  const unexportableCopies = damagedCopies.filter((copy) => !copy.exportable)
  const quotaReached = restoreCopies.length >= restoreRecoveryLimit
  if (!copies.length && !open) return null

  function close() {
    dialogRef.current?.close?.()
    setOpen(false)
    cancelRemoval()
    openerRef.current?.focus()
  }

  function cancelRemoval() {
    confirmDialogRef.current?.close?.()
    setConfirmTarget(null)
  }

  async function downloadCopy(copy: (typeof copies)[number]) {
    setBusy(true)
    try {
      if (!copy.exportable || copy.hash === null)
        throw new Error(
          isEn
            ? 'A JSON export would lose data. This record cannot be marked as downloaded or removed.'
            : '该记录无法以 JSON 无损导出，不会标记为已下载或允许移除。',
        )
      if (copy.kind === 'quick-read' && accountId) {
        const backup = await createAccountBackup(accountId)
        const saved = backup.data.preferences.find((row) => row.key === copy.key)
        if (!saved || contentHash(saved.value) !== copy.hash)
          throw new Error(
            isEn ? 'The recovery copy changed. Download it again.' : '恢复副本已变化，请重新下载。',
          )
        downloadJson(backup, getAccountBackupFilename(accountId))
      } else
        downloadJson(
          copy.backup,
          copy.kind === 'restore-damaged'
            ? `soda-terminal-damaged-restore-recovery-${copy.date?.slice(0, 10) ?? 'unknown'}-${recoveryFilenameSuffix(copy.key)}.json`
            : `soda-terminal-before-restore-${copy.date?.slice(0, 10) ?? 'unknown'}-${recoveryFilenameSuffix(copy.key)}.json`,
        )
      const downloadedHash = copy.hash
      setDownloaded((current) => ({ ...current, [copy.key]: downloadedHash }))
      setMessage(
        copy.kind === 'restore-damaged'
          ? isEn
            ? 'The original damaged record is downloading. Keep the file somewhere safe.'
            : '已开始下载损坏记录的原始内容，请确认文件已妥善保管。'
          : isEn
            ? 'Download started. Keep the file somewhere safe.'
            : '已开始下载，请保管好文件。',
      )
    } catch (error) {
      setMessage(
        assetOperationErrorMessage(
          error,
          isEn ? 'The recovery copy operation failed.' : '恢复副本操作失败。',
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  async function downloadBeforeQuickRead(copy: RecoveryCopy) {
    if (!accountId || !copy.hash) return
    setBusy(true)
    try {
      const backup = await createQuickReadBeforeBackup(
        accountId,
        copy.key,
        copy.hash,
        undefined,
        undefined,
        locale,
      )
      downloadJson(backup, getAccountBackupFilename(backup.account.id))
      setMessage(
        isEn
          ? 'Downloading your pre-import Drive Discs and Agent progress. You can restore this file separately in Account & Backup.'
          : '已开始下载导入前的驱动盘和养成。可在账户与备份中独立恢复这份文件。',
      )
    } catch (error) {
      setMessage(
        assetOperationErrorMessage(
          error,
          isEn ? 'The pre-import assets could not be exported.' : '导入前资产导出失败。',
        ),
      )
    } finally {
      setBusy(false)
    }
  }

  function requestRemoval(copy: (typeof copies)[number]) {
    try {
      if (!copy.exportable || copy.hash === null)
        throw new Error(
          isEn
            ? 'A JSON export would lose data. The record must stay on this device.'
            : '该记录无法以 JSON 无损导出，不能确认保管或移除。',
        )
      if (downloaded[copy.key] !== copy.hash)
        throw new Error(
          isEn
            ? 'Download this copy and check that the file is safe first.'
            : '请先下载此副本并确认文件已妥善保管。',
        )
      setConfirmTarget(copy)
      setConfirmationError('')
    } catch (error) {
      setMessage(
        assetOperationErrorMessage(
          error,
          isEn ? 'The recovery copy operation failed.' : '恢复副本操作失败。',
        ),
      )
    }
  }

  async function confirmAndRemove() {
    if (!confirmTarget || removalPending.current) return
    const copy = confirmTarget
    removalPending.current = true
    setBusy(true)
    setConfirmationError('')
    try {
      if (copy.kind === 'quick-read' && accountId)
        await removeSavedAssetQuickReadRecovery(
          accountId,
          copy.key,
          copy.hash!,
          'downloaded_and_keep_external_copy',
        )
      else if (copy.kind === 'restore-damaged')
        await removeDamagedRestoreRecovery(
          copy.key,
          copy.hash!,
          'downloaded_and_keep_external_copy',
        )
      else
        await removeSavedRestoreRecovery(copy.key, copy.hash!, 'downloaded_and_keep_external_copy')
      setMessage(
        copy.kind === 'restore-damaged'
          ? isEn
            ? 'The damaged record was removed. Your account data, active account and other copies are unchanged.'
            : '已移除这条损坏记录，账户资料、活动账户与其他副本未改动。'
          : isEn
            ? 'Local copy removed. Your account data is unchanged.'
            : '已移除本机副本，账户资料未改动。',
      )
      cancelRemoval()
    } catch (error) {
      setConfirmationError(
        assetOperationErrorMessage(
          error,
          isEn ? 'The recovery copy operation failed.' : '恢复副本操作失败。',
        ),
      )
      setMessage(
        assetOperationErrorMessage(
          error,
          isEn ? 'The recovery copy operation failed.' : '恢复副本操作失败。',
        ),
      )
    } finally {
      removalPending.current = false
      setBusy(false)
    }
  }

  return (
    <>
      {copies.length > 0 && (
        <button
          ref={openerRef}
          type="button"
          className="button button--quiet quiet"
          onClick={() => {
            setMessage('')
            setOpen(true)
            dialogRef.current?.showModal?.()
          }}
        >
          {t('recovery.button', { count: copies.length })}
        </button>
      )}
      <dialog
        ref={dialogRef}
        open={open || undefined}
        className="soda-asset-dialog restore-recovery__dialog"
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (busy) event.preventDefault()
        }}
        onClose={() => {
          setOpen(false)
          openerRef.current?.focus()
        }}
      >
        <header>
          <h2 id={titleId}>{t('recovery.title')}</h2>
          <button
            type="button"
            className="button button--quiet quiet"
            disabled={busy}
            onClick={close}
          >
            {t('common.close')}
          </button>
        </header>
        <p>{t('recovery.subtitle')}</p>
        {damagedCopies.length > 0 && (
          <p role="alert">
            {t('recovery.damagedAlert', { count: damagedCopies.length })}
            {unexportableCopies.length > 0 &&
              t('recovery.unexportableNote', { count: unexportableCopies.length })}
          </p>
        )}
        {quotaReached && (
          <p role="status">{t('recovery.quotaNotice', { limit: restoreRecoveryLimit })}</p>
        )}
        {copies.map((copy) => (
          <div
            className="restore-recovery__row"
            data-recovery-state={copy.kind === 'restore-damaged' ? 'damaged' : 'usable'}
            key={copy.key}
          >
            <p>
              {copy.kind === 'restore-damaged' && t('recovery.damagedPrefix')}
              {displayScope(copy)} ·{' '}
              {copy.date ? new Date(copy.date).toLocaleString(locale) : t('recovery.unknownDate')}
            </p>
            {copy.damageReason && (
              <p>
                {copy.safetyIssue
                  ? isEn
                    ? `This record contains ${safetyIssueLabel(copy.safetyIssue, true)}. JSON cannot preserve its original data.`
                    : `检测到 ${safetyIssueLabel(copy.safetyIssue, false)}；该记录不能以 JSON 无损导出或保持原记录类型。`
                  : damageReasonLabel(copy.damageReason, isEn)}
                {isEn ? ' ' : '；'}
                {copy.exportable
                  ? isEn
                    ? 'The original content can be downloaded for reference. It cannot be restored.'
                    : '可下载原始内容留档，不能用于恢复。'
                  : isEn
                    ? 'This record must stay on the device because exporting it would lose data.'
                    : '为保护原记录，不提供有损下载完成标记或移除。'}
              </p>
            )}
            <button
              type="button"
              className="button button--quiet"
              disabled={busy || !copy.exportable}
              onClick={() => void downloadCopy(copy)}
            >
              {copy.exportable
                ? copy.kind === 'restore-damaged'
                  ? t('recovery.downloadRaw')
                  : t('recovery.downloadBackup')
                : t('recovery.cannotExport')}
            </button>
            {copy.kind === 'quick-read' && accountId && (
              <button
                type="button"
                className="button button--quiet"
                disabled={busy}
                onClick={() => void downloadBeforeQuickRead(copy)}
              >
                {t('recovery.exportBeforeQuickRead')}
              </button>
            )}
            <button
              type="button"
              className="button button--quiet"
              disabled={
                busy || !copy.exportable || copy.hash === null || downloaded[copy.key] !== copy.hash
              }
              onClick={() => requestRemoval(copy)}
            >
              {copy.exportable
                ? copy.kind === 'restore-damaged'
                  ? t('recovery.removeDamaged')
                  : t('recovery.removeLocalCopy')
                : t('recovery.cannotRemove')}
            </button>
          </div>
        ))}
        {message && <p role="status">{message}</p>}
      </dialog>
      {confirmTarget && (
        <dialog
          ref={confirmDialogRef}
          className="soda-asset-dialog restore-recovery__dialog restore-recovery__confirm-dialog"
          aria-labelledby={confirmTitleId}
          aria-describedby={confirmDescId}
          aria-modal="true"
          onCancel={(event) => {
            if (busy) event.preventDefault()
            else cancelRemoval()
          }}
          onClose={cancelRemoval}
        >
          <header>
            <h2 id={confirmTitleId}>
              {confirmTarget.kind === 'restore-damaged'
                ? t('recovery.confirmDamagedTitle', { scope: displayScope(confirmTarget) })
                : t('recovery.confirmCopyTitle', { scope: displayScope(confirmTarget) })}
            </h2>
            <button
              type="button"
              className="button button--quiet quiet"
              disabled={busy}
              onClick={cancelRemoval}
            >
              {t('common.close')}
            </button>
          </header>
          <p id={confirmDescId}>
            {confirmTarget.kind === 'restore-damaged'
              ? t('recovery.confirmDamagedDesc')
              : t('recovery.confirmCopyDesc', {
                  date: confirmTarget.date
                    ? new Date(confirmTarget.date).toLocaleString(locale)
                    : t('common.unknown'),
                })}
          </p>
          {confirmationError ? <p role="alert">{confirmationError}</p> : null}
          <div className="restore-recovery__confirm-actions">
            <button
              ref={confirmCancelRef}
              type="button"
              className="button button--quiet quiet"
              disabled={busy}
              onClick={cancelRemoval}
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="button button--primary"
              disabled={busy}
              onClick={() => void confirmAndRemove()}
            >
              {confirmTarget.kind === 'restore-damaged'
                ? t('recovery.confirmRemoveDamaged')
                : t('recovery.confirmRemoveCopy')}
            </button>
          </div>
        </dialog>
      )}
    </>
  )
}
