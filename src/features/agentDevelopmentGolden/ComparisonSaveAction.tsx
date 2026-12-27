import { useState, type ReactNode } from 'react'
import { useI18n } from '../../i18n'
import { PlanningDialog } from '../../pages/TeamSolverWorkspaceParts'

export function ComparisonSaveAction({
  overwriteKey,
  agentName,
  candidate,
  className = 'button primary',
  disabled,
  onSave,
  children,
}: {
  overwriteKey?: string
  agentName: string
  candidate: string
  className?: string
  disabled: boolean
  onSave: () => void
  children: ReactNode
}) {
  const { locale } = useI18n()
  const en = locale === 'en'
  const [pending, setPending] = useState<string | null>(null)
  const confirming = pending !== null && pending === overwriteKey && !disabled
  // Discard on the first change, including a switch away and back to the same rank.
  if (pending !== null && !confirming) setPending(null)
  return (
    <>
      <button
        className={className}
        type="button"
        disabled={disabled}
        aria-haspopup={overwriteKey && !disabled ? 'dialog' : undefined}
        onClick={() => (overwriteKey ? setPending(overwriteKey) : onSave())}
      >
        {children}
      </button>
      {confirming && (
        <PlanningDialog
          title={en ? 'Replace the saved build?' : '覆盖已保存的养成方案？'}
          description={
            en
              ? `Replace the saved build for ${agentName} with ${candidate}? Your in-game equipment will stay the same.`
              : `用${candidate}覆盖${agentName}已保存的养成方案？游戏内装备不会改变。`
          }
          onCancel={() => setPending(null)}
        >
          <div className="button-row">
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setPending(null)}
            >
              {en ? 'Cancel' : '取消'}
            </button>
            <button
              type="button"
              className="button button--primary primary-action"
              onClick={() => {
                setPending(null)
                onSave()
              }}
            >
              {en ? 'Replace' : '覆盖保存'}
            </button>
          </div>
        </PlanningDialog>
      )}
    </>
  )
}
