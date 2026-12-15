import { useBuildGoal, setBuildGoal } from './useBuildGoal'
import { useI18n } from '../i18n'
import './build-goal-switch.css'

export function BuildGoalSwitch({ agentId }: { agentId: string }) {
  const active = useBuildGoal(agentId)
  const en = useI18n().locale === 'en'
  return (
    <div role="group" aria-label={en ? 'Build goal' : '培养档位'} className="build-goal-switch">
      <button type="button" aria-pressed={active} onClick={() => setBuildGoal(agentId, true)}>
        {en ? 'Ready' : '达标'}
      </button>
      <button type="button" aria-pressed={!active} onClick={() => setBuildGoal(agentId, false)}>
        {en ? 'Endgame' : '毕业'}
      </button>
    </div>
  )
}
