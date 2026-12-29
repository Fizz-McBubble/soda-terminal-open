import { useAppLocale } from '../i18n/translate'
import { useEffect, useId, useRef } from 'react'

export function AssetQuickReadRecovery({
  mode,
  restoreLabel,
  notice,
  targetAccountName,
  hasRecovery,
  disabled,
  armed,
  restoring,
  failureMessage,
  onArm,
  onCancel,
  onRestore,
}: {
  mode: 'legacy' | 'current'
  restoreLabel: '撤销本次导入' | '撤销上次导入'
  notice: string
  targetAccountName?: string
  hasRecovery: boolean
  disabled: boolean
  armed: boolean
  restoring: boolean
  failureMessage?: string
  onArm: () => void
  onCancel: () => void
  onRestore: () => Promise<void>
}) {
  const isEn = useAppLocale() === 'en'
  const label = isEn
    ? restoreLabel === '撤销本次导入'
      ? 'Undo this import'
      : 'Undo previous import'
    : restoreLabel
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  useEffect(() => {
    if (!armed) return
    const dialog = dialogRef.current
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
    }
    cancelRef.current?.focus({ preventScroll: true })
    const trigger = triggerRef.current
    return () => {
      if (trigger?.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [armed])

  const actions = hasRecovery ? (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="button button--quiet asset-quick-read__recovery-trigger"
        aria-label={label}
        title={notice || label}
        disabled={disabled}
        onClick={onArm}
      >
        {label}
      </button>
      {armed && (
        <dialog
          ref={dialogRef}
          className="scanner-task__confirmation"
          aria-labelledby={titleId}
          onCancel={(event) => {
            event.preventDefault()
            if (!restoring) onCancel()
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Tab') return
            const buttons =
              dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')
            if (!buttons?.length) return
            const first = buttons[0]!,
              last = buttons[buttons.length - 1]!
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault()
              last.focus()
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault()
              first.focus()
            }
          }}
        >
          <h3 id={titleId}>{isEn ? 'Undo this Quick Read import?' : '撤销这次资产快读导入？'}</h3>
          {notice && <p className="scanner-task__confirmation-notice">{notice}</p>}
          {targetAccountName && (
            <p className="scanner-task__confirmation-target">
              {isEn ? 'Target account: ' : '目标账户：'}
              <strong>{targetAccountName}</strong>
            </p>
          )}
          <p role={failureMessage ? 'alert' : undefined}>
            {failureMessage ||
              (isEn
                ? 'Undo restores your Agents and Drive Discs to their state before this import. If your assets changed or a saved plan uses a disc that would be removed or changed, undo stops and your data stays as it is.'
                : '撤销会恢复导入前的代理人资料和驱动盘仓库。如果导入后资产有变动，或已保存的方案用到了撤销时会移除或改动的盘，撤销会停止，现有资料保持不变。')}
          </p>
          <div className="scanner-task__confirmation-actions">
            <button
              ref={cancelRef}
              type="button"
              className="button button--quiet"
              disabled={restoring}
              onClick={onCancel}
            >
              {isEn ? 'Cancel' : '取消'}
            </button>
            <button
              type="button"
              className="button"
              disabled={disabled}
              onClick={() => void onRestore()}
            >
              {restoring
                ? isEn
                  ? 'Undoing…'
                  : '正在撤销…'
                : isEn
                  ? 'Confirm undo'
                  : '确认撤销导入'}
            </button>
          </div>
        </dialog>
      )}
    </>
  ) : null
  if (mode === 'current') return actions
  return (
    <div className="asset-quick-read__recovery">
      <p>{notice}</p>
      {actions}
    </div>
  )
}
