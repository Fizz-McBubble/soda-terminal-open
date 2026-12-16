import { useRef, useState } from 'react'
import { deleteAccountPlanningDraft } from '../accounts/planningDraftReads'
import { useI18n } from '../i18n'
import { PlanningDialog } from './TeamSolverWorkspaceParts'
import type { TeamLoadoutOverviewItem } from './teamLoadoutOverviewModel'

export function SavedOverviewDeleteDialog({
  accountId,
  item,
  onCancel,
  onDeleted,
}: {
  accountId: string | null | undefined
  item: Pick<TeamLoadoutOverviewItem, 'id' | 'title'>
  onCancel: () => void
  onDeleted: (title: string) => void | Promise<void>
}) {
  const { locale } = useI18n()
  const isEn = locale === 'en'
  const pending = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cancel = () => {
    if (!pending.current) onCancel()
  }
  return (
    <PlanningDialog
      title={isEn ? 'Delete saved plan?' : '删除已保存方案？'}
      description={
        isEn
          ? `This deletes 1 saved plan “${item.title}”. Your assets, warehouse, and game data will not be affected.`
          : `将删除 1 个已保存方案“${item.title}”。不会影响资产、仓库或游戏数据。`
      }
      onCancel={cancel}
    >
      {error ? <p role="alert">{error}</p> : null}
      <div className="button-row">
        <button autoFocus type="button" disabled={busy} onClick={cancel}>
          {isEn ? 'Cancel' : '取消'}
        </button>
        <button
          className="button--danger"
          type="button"
          disabled={busy}
          onClick={async () => {
            if (pending.current) return
            if (!accountId) {
              setError(
                isEn
                  ? 'The active account is unavailable. Close this dialog and reselect an account.'
                  : '当前账户不可用，请关闭后重新选择账户。',
              )
              return
            }
            pending.current = true
            setBusy(true)
            setError(null)
            try {
              await deleteAccountPlanningDraft(accountId, item.id.replace(/^saved:/, ''))
            } catch {
              pending.current = false
              setBusy(false)
              setError(isEn ? 'Failed to delete. Please try again.' : '删除失败，请重试。')
              return
            }
            try {
              await onDeleted(item.title)
            } finally {
              pending.current = false
              setBusy(false)
            }
          }}
        >
          {busy ? (isEn ? 'Deleting…' : '正在删除…') : isEn ? 'Delete plan' : '确认删除'}
        </button>
      </div>
    </PlanningDialog>
  )
}
