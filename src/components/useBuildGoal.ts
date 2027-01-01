import { useSyncExternalStore } from 'react'
import type { ReadinessTarget } from '../application/buildReadiness'
// Session preferences, keyed by agent. No roster writes or solver invalidation.
const pref = 'soda.build-goals.v1'
function readGoals(): ReadonlySet<string> {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(pref) ?? '[]')
    if (Array.isArray(stored))
      return new Set(
        stored.filter(
          (id): id is string => typeof id === 'string' && /^agent-[a-z0-9-]{1,56}$/.test(id),
        ),
      )
  } catch {
    /* Storage may be blocked. This tab still keeps its current choices. */
  }
  return new Set()
}
let ready: ReadonlySet<string> = readGoals()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function useReadyAgents() {
  return useSyncExternalStore(
    subscribe,
    () => ready,
    () => ready,
  )
}
export function selectedBuildGoal(agentId: string) {
  return ready.has(agentId) ? ('ready' as const) : ('graduation' as const)
}
export function useBuildGoal(agentId?: string) {
  const selected = useReadyAgents()
  return Boolean(agentId && selected.has(agentId))
}

export function setBuildGoal(agentId: string, value: boolean) {
  if (value === ready.has(agentId)) return
  const next = new Set(ready)
  if (value) next.add(agentId)
  else next.delete(agentId)
  ready = next
  try {
    sessionStorage.setItem(pref, JSON.stringify([...next]))
  } catch {
    /* Keep the in-memory selection. */
  }
  listeners.forEach((listener) => listener())
}
export function readinessReason(basis: ReadinessTarget['basis'], en: boolean, agentId?: string) {
  switch (basis) {
    case 'guide':
      return en
        ? 'Ready uses the guide minimum. Endgame follows the full buff requirement.'
        : '达标看攻略起点，毕业看增益满档。'
    case 'afterburn':
      return en
        ? '300 AP caps the Afterburn bonus. Aim for 350+ for the endgame build.'
        : '300 精通吃满余烬加成，毕业配装再追 350 以上。'
    case 'community':
      if (agentId === 'agent-kafka')
        return en
          ? 'Both goals are build recommendations based on early guides and the released stats. Energy Regen only shows the conversion cap.'
          : '两档是按初版攻略和实装面板整理的配装建议。回能只看转化上限，不计入进度。'
      if (agentId === 'agent-astra' || agentId === 'agent-pan-yinhu')
        return en
          ? 'Ready sets an ATK target for this build. Endgame uses the buff cap for your Core Skill and Mindscape.'
          : '达标先看攻击力，毕业按当前核心技和影画计算增益上限。'
      if (agentId === 'agent-roxy')
        return en
          ? 'Use the CRIT Rate on your stat screen. The signature W-Engine’s bonus is already accounted for.'
          : '看局外暴击率。已装备专属音擎时，目标已计入它的加成，无需再扣。'
      if (agentId === 'agent-sunna')
        return en
          ? 'Keep Energy Regen on slot 6. Raise ATK without interrupting your rotation.'
          : '6 号位保留回能，先保证循环，再补攻击力。'
      if (agentId === 'agent-trigger')
        return en
          ? 'Keep Impact on slot 6. The Ready CRIT Rate target uses King of the Summit.'
          : '6 号位保留冲击力。达标暴击率按山大王套装的触发要求计算。'
      if (agentId === 'agent-jane')
        return en
          ? 'Compare ATK and Anomaly Mastery here. Check Anomaly Proficiency in combat.'
          : '局外看攻击力和异常掌控，异常精通进战斗后再核对。'
      return en
        ? 'Ready uses community checkpoints for comparable stats. Endgame keeps this build’s original targets.'
        : '达标先看社区配装的阶段目标，毕业沿用当前方案的完整要求。'
  }
}
