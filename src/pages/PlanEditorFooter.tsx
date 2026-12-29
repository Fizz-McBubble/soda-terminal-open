import { useRef, type RefObject } from 'react'
import type { NavigateFunction } from 'react-router-dom'
import { usePageOperationScope } from '../components/usePageOperationScope'
import { useI18n } from '../i18n'
import { PlanningDialog } from './TeamSolverWorkspaceParts'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import { planSaveFeedback } from './planSaveFeedback'

export function PlanEditorFooter({
  deleteAction,
  kind,
  generated,
  saved,
  save,
  saving,
  savingRef,
  scopeIdentity,
  readOnly,
  message,
  confirmLeave,
  setConfirmLeave,
  discard,
  backButton,
  navigate,
  back,
}: {
  deleteAction?: import('react').ReactNode
  kind: 'team' | 'agent'
  generated: boolean
  saved: boolean
  save: () => Promise<boolean>
  saving: boolean
  savingRef: RefObject<boolean>
  scopeIdentity: string
  readOnly: boolean
  message: string
  confirmLeave: boolean
  setConfirmLeave: (value: boolean) => void
  discard: () => void
  backButton: RefObject<HTMLButtonElement | null>
  navigate: NavigateFunction
  back: string
}) {
  const { t, locale } = useI18n()
  const copy = useSecondarySurfaceCopy()
  const savedMessage = /^已保存“(.+)”，刷新后可以继续调整。$/u.exec(message)
  const visibleMessage = savedMessage
    ? copy('已保存“{0}”，刷新后可以继续调整。', [savedMessage[1]])
    : planSaveFeedback(message, locale)
  const leaveIntent = useRef(0)
  const captureLeaveScope = usePageOperationScope(scopeIdentity)
  const showFooterRow =
    Boolean(deleteAction) ||
    (kind !== 'team' && (generated || kind === 'agent')) ||
    (!saved && kind !== 'team')
  return (
    <>
      {showFooterRow ? (
        <div className="button-row">
          {deleteAction}
          {kind !== 'team' && (generated || kind === 'agent') ? (
            <button
              className="button button--primary primary-action"
              type="button"
              onClick={save}
              disabled={readOnly || saving}
            >
              {t('planFooter.saveAgentPlan')}
            </button>
          ) : null}
          {!saved && kind !== 'team' ? (
            <span className="muted-note">{t('planFooter.saveHint')}</span>
          ) : null}
        </div>
      ) : null}
      {message ? (
        <p role={message.startsWith('已保存') ? 'status' : 'alert'}>{visibleMessage}</p>
      ) : null}
      {confirmLeave ? (
        <PlanningDialog
          title={t('planFooter.unsavedTitle')}
          description={t('planFooter.unsavedDesc')}
          onCancel={() => {
            leaveIntent.current += 1
            setConfirmLeave(false)
            window.setTimeout(() => backButton.current?.focus(), 0)
          }}
        >
          <div className="button-row">
            <button
              type="button"
              className="button button--secondary"
              autoFocus
              onClick={() => {
                leaveIntent.current += 1
                setConfirmLeave(false)
                window.setTimeout(() => backButton.current?.focus(), 0)
              }}
            >
              {t('planFooter.stay')}
            </button>
            <button
              type="button"
              className="button button--primary"
              disabled={saving}
              onClick={async () => {
                if (savingRef.current) return
                const intent = ++leaveIntent.current
                const isCurrentLeave = captureLeaveScope()
                if ((await save()) && isCurrentLeave() && leaveIntent.current === intent)
                  navigate(back)
              }}
            >
              {t('planFooter.saveAndLeave')}
            </button>
            <button
              type="button"
              className="button button--danger"
              disabled={saving}
              onClick={() => {
                if (savingRef.current) return
                discard()
                navigate(back)
              }}
            >
              {t('planFooter.discard')}
            </button>
          </div>
        </PlanningDialog>
      ) : null}
    </>
  )
}
