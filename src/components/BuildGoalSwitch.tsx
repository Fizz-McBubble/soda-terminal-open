import { useRef } from 'react'
import { useBuildGoal, setBuildGoal } from './useBuildGoal'
import { useI18n } from '../i18n'
import { useSlidingIndicator } from '../motion/useSlidingIndicator'
import './build-goal-switch.css'

export function BuildGoalSwitch({ agentId }: { agentId: string }) {
  const active = useBuildGoal(agentId)
  const { locale } = useI18n()
  const en = locale === 'en'
  const groupRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  useSlidingIndicator({
    containerRef: groupRef,
    indicatorRef,
    activeSelector: 'button[aria-pressed="true"]',
    activeKey: `${locale}:${active ? 'ready' : 'endgame'}`,
    axis: 'horizontal',
  })
  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={en ? 'Build goal' : '培养档位'}
      className="build-goal-switch"
    >
      <span ref={indicatorRef} className="build-goal-switch__indicator" aria-hidden="true" />
      <button type="button" aria-pressed={active} onClick={() => setBuildGoal(agentId, true)}>
        {en ? 'Ready' : '达标'}
      </button>
      <button type="button" aria-pressed={!active} onClick={() => setBuildGoal(agentId, false)}>
        {en ? 'Endgame' : '毕业'}
      </button>
    </div>
  )
}
