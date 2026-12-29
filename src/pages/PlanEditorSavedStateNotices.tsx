import { useSavedEdit } from './optimizer/useSavedEdit'
import { useSecondarySurfaceCopy } from './secondarySurfaceCopy'
import type { SavedLuminizeReplay32 } from '../application/savedLuminizeReplay32'
import type { FormedTeamReference as Reference } from '../application/publicFormedTeamReference'

import { SavedEquipmentNote } from './SavedEquipmentNote'

export function PlanEditorSavedStateNotices({
  objectiveNote,
  needsTeamRecovery,
  staleNotice,
  reanalyze,
  luminizeSettlement32,
  currentSavedDiscScore = false,
}: {
  objectiveNote: string | undefined
  needsTeamRecovery: boolean
  staleNotice: string | null | undefined
  reanalyze: () => void
  luminizeSettlement32?: SavedLuminizeReplay32
  formedTeamReference?: Reference
  currentSavedDiscScore?: boolean
}) {
  const copy = useSecondarySurfaceCopy()
  const savedEdit = useSavedEdit()
  return (
    <>
      <SavedEquipmentNote note={objectiveNote} settlement={luminizeSettlement32} />
      {needsTeamRecovery && staleNotice ? (
        <section
          className="panel status-card"
          role="status"
          aria-label={currentSavedDiscScore ? copy('原盘当前评分说明') : copy('已保存方案重新匹配')}
        >
          <p>
            {currentSavedDiscScore
              ? copy('已用最新资料重新评估原来的 18 张驱动盘，已保存的记录没有改变。')
              : staleNotice}
          </p>
          {!currentSavedDiscScore && !savedEdit ? (
            <button className="button button--secondary" type="button" onClick={reanalyze}>
              {copy('重新匹配当前队伍')}
            </button>
          ) : null}
        </section>
      ) : null}
    </>
  )
}
