import { useSecondarySurfaceCopy } from '../secondarySurfaceCopy'
import type { Dispatch, SetStateAction } from 'react'
import type { AccountPlanningDraft } from '../../accounts/types'
import { getAgentName } from '../../i18n/localizedRosterNames'
import { remainingBoxPlanReservation } from '../../application/remainingBox'
import type { useAccountDecisionWorld } from '../../application/accountDecisionWorldHooks'

export function TeamRemainingBoxSelector({
  savedTeamPlans,
  decisionWorld,
  reservedPlanIds,
  setReservedPlanIds,
  remainingBoxOpen,
  setRemainingBoxOpen,
  onStartRemainingBoxAnalysis,
  analysisRunning,
  remainingBoxError,
}: {
  savedTeamPlans: AccountPlanningDraft[] | undefined
  decisionWorld: ReturnType<typeof useAccountDecisionWorld>
  reservedPlanIds: string[]
  setReservedPlanIds: Dispatch<SetStateAction<string[]>>
  remainingBoxOpen: boolean
  setRemainingBoxOpen: (open: boolean) => void
  onStartRemainingBoxAnalysis: () => void
  analysisRunning: boolean
  remainingBoxError: string | null
}) {
  const copy = useSecondarySurfaceCopy()
  if (!savedTeamPlans || savedTeamPlans.length === 0) return null

  return (
    <details
      className="f5v-remaining-box"
      aria-label={copy('用其他角色配队')}
      open={remainingBoxOpen}
      onToggle={(event) => setRemainingBoxOpen(event.currentTarget.open)}
    >
      <summary>{copy('再组一队')}</summary>
      <div className="f5v-remaining-box__content">
        <p>
          {copy(
            '勾选要保留的队伍，新队会避开这些成员和方案里的盘。「全队只用闲置盘」还会避开其他角色穿着的盘。',
          )}
        </p>
        <div className="f5v-remaining-box__plans">
          {savedTeamPlans.map((plan) => {
            let ready = false
            if (decisionWorld.liveInput) {
              try {
                remainingBoxPlanReservation(plan, decisionWorld.liveInput)
                ready = true
              } catch {
                /* displayed below */
              }
            }
            return (
              <label key={plan.id} className="f5v-remaining-box__plan">
                <input
                  type="checkbox"
                  checked={reservedPlanIds.includes(plan.id)}
                  onChange={(event) =>
                    setReservedPlanIds((ids) =>
                      event.target.checked ? [...ids, plan.id] : ids.filter((id) => id !== plan.id),
                    )
                  }
                />
                <span className="f5v-remaining-box__identity">
                  <strong>{plan.selection.agentIds.map(getAgentName).join(' · ')}</strong>
                </span>
                <span className={`f5v-remaining-box__readiness${ready ? '' : ' is-incomplete'}`}>
                  {ready ? copy('18 张盘齐全') : copy('需核对配装')}
                </span>
              </label>
            )
          })}
        </div>
        <button
          className="button button--primary f5v-box-analysis-entry__action"
          type="button"
          onClick={onStartRemainingBoxAnalysis}
          disabled={!reservedPlanIds.length || analysisRunning}
        >
          {copy('推荐另一队')}
        </button>
        {remainingBoxError ? <p role="alert">{remainingBoxError}</p> : null}
      </div>
    </details>
  )
}
