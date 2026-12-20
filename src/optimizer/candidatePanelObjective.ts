import { boundedLacerationMultipliers } from '../calculation/dynamic/lacerationProbability'
import {
  remielleTeamAttackTarget,
  reviewedDevelopmentSource,
} from '../gameDataPacks/active/reviewedDevelopmentFacts'
import {
  sunbringerSetCrit,
  sunbringerSharpWindow,
} from '../gameDataPacks/active/sunbringerSharpWindow'
import type { DriveDisc } from '../domain/schemas'
import {
  projectOutOfCombatMenuPanel,
  projectOutOfCombatPanel,
  type PanelInput,
} from '../calculation/outOfCombatPanel'
import { compareCandidatePanelPriority } from './candidateSearchFacts'
import {
  candidatePanelPolicyPrerequisites,
  getCandidatePanelPolicy,
  getCandidatePanelPolicyForContext,
  hasContextualAttackTargetPolicy,
  type CandidatePanelPolicy,
  type CandidatePanelPriorityStat,
} from '../gameDataPacks/candidatePanelPolicy'

export type CandidatePanelInput = Omit<PanelInput, 'discs' | 'mindscape'> & {
  mindscape?: number | null
  specialLevel?: number
  memberIds?: readonly string[]
}
export const candidatePanelObjectiveVersion = 'reviewed-context-panel-priority-r5' as const
export type CandidatePanelObjective = {
  attackDeficit: number
  hpDeficit?: number
  anomalyProficiency: number
  energyRegen?: number
  sharp?: number
  priorityStat?: CandidatePanelPriorityStat
}
export type CandidatePanelObjectiveTarget = CandidatePanelPolicy
export type CandidatePanelObjectiveStatus = 'applied' | 'limited' | 'unsupported'

type CandidateSetPlan = {
  pattern: '4+2' | '2+2+2'
  primarySets: readonly string[]
}

type ResolvedSetPlan = {
  pattern: '4+2' | '2+2+2'
  activeSets: readonly string[]
}

function panelInputWithKnownMindscape(
  panelInput: CandidatePanelInput,
  discs: DriveDisc[],
): PanelInput | undefined {
  if (panelInput.mindscape == null) return undefined
  return { ...panelInput, mindscape: panelInput.mindscape, discs }
}

export function hasCandidatePanelObjective(agentId: string) {
  return (
    agentId === 'agent-remielle' ||
    agentId === 'agent-sunbringer' ||
    getCandidatePanelPolicy(agentId) !== null ||
    hasContextualAttackTargetPolicy(agentId)
  )
}

/** Only adopted executable targets belong here; ordinary guide ranges are not hard gates. */
export function getCandidatePanelObjectiveTarget(
  agentId: string,
  panelInput?: CandidatePanelInput,
): CandidatePanelObjectiveTarget | null {
  if (panelInput?.mindscape === null) return null
  if (
    panelInput?.agentId === agentId &&
    (agentId === 'agent-remielle' || agentId === 'agent-sunbringer')
  ) {
    const source = reviewedDevelopmentSource(agentId)
    if (!source) return null
    const sourceId = source.contentHash
    if (agentId === 'agent-remielle') {
      const minimumAttack = remielleTeamAttackTarget(panelInput.memberIds)
      return minimumAttack
        ? {
            agentId,
            sourceId,
            minimumAttack,
            priorityStat: 'anomalyProficiency',
            requiresPreciseInitialStats: true,
          }
        : null
    }
    const sharpWindow =
      panelInput.core === 5
        ? sunbringerSharpWindow(panelInput.wEngine.id, panelInput.wEngine.refinement)
        : undefined
    return sharpWindow
      ? { agentId, sourceId, sharpWindow, priorityStat: 'sharp', minimumAttack: 0 }
      : null
  }
  const policy =
    panelInput?.agentId === agentId
      ? getCandidatePanelPolicyForContext(agentId, {
          mindscape: panelInput.mindscape,
          coreLevel: panelInput.core + 2,
          specialLevel: panelInput.specialLevel,
        })
      : getCandidatePanelPolicy(agentId)
  if (!policy || panelInput?.agentId !== agentId) return null
  return candidatePanelPolicyPrerequisites(policy, {
    // PanelInput stores unenhanced Core as -1 and A-F as 0-5 (game levels 1-7).
    coreLevel: panelInput.core + 2,
  }).coreSatisfied
    ? policy
    : null
}
export function compareCandidatePanelObjective(
  left?: CandidatePanelObjective,
  right?: CandidatePanelObjective,
) {
  return compareCandidatePanelPriority(left, right)
}

/** Keep a bounded search's threshold coordinate separate from its final local tie breaker. */
export function candidatePanelObjectiveBeamComparator<
  T extends { attack?: number; priority?: number },
>(target: CandidatePanelObjectiveTarget, base: number, tieBreak: (a: T, b: T) => number) {
  const threshold = target.sharpWindow
    ? 200 - target.sharpWindow.critRate - 12
    : (target.minimumInitialHp ?? target.minimumAttack)
  return (a: T, b: T) =>
    Math.min(threshold, base + b.attack!) - Math.min(threshold, base + a.attack!) ||
    b.priority! - a.priority! ||
    tieBreak(a, b)
}

export function candidatePanelObjectiveSupportsSetPlans(
  target: CandidatePanelObjectiveTarget | null,
  setPlans: readonly CandidateSetPlan[],
) {
  const requiredSet = target?.requiredFourPieceSet
  return (
    !requiredSet ||
    setPlans.some((plan) => plan.pattern === '4+2' && plan.primarySets.includes(requiredSet))
  )
}

export function candidatePanelObjectiveAppliesToSetPlan(
  target: CandidatePanelObjectiveTarget | null,
  setPlan: ResolvedSetPlan,
) {
  const requiredSet = target?.requiredFourPieceSet
  return !requiredSet || (setPlan.pattern === '4+2' && setPlan.activeSets[0] === requiredSet)
}

export function resolveCandidatePanelObjectiveStatus(input: {
  requested: boolean
  hasApplicableBuild: boolean
  hasOtherBuild: boolean
  searchLimited: boolean
}) {
  const mixedBranches = input.hasApplicableBuild && input.hasOtherBuild
  const status: CandidatePanelObjectiveStatus | undefined = !input.requested
    ? undefined
    : !input.hasApplicableBuild
      ? 'unsupported'
      : input.searchLimited || mixedBranches
        ? 'limited'
        : 'applied'
  return { status, mixedBranches }
}

export function candidatePanelObjectiveWarning(
  target: CandidatePanelObjectiveTarget,
  status: CandidatePanelObjectiveStatus,
  mixedBranches: boolean,
) {
  if (target.sharpWindow)
    return status === 'unsupported'
      ? '当前配装缺少可核对的锐暴条件，沿用候选顺序。'
      : '按极昼期间的防御、火伤和锐暴期望比较，战斗暴击率最多计入200%。'
  if (target.minimumInitialHp !== undefined)
    return status === 'unsupported'
      ? `初始生命目标所需精确面板条件不足，保留来源候选顺序。`
      : `优先缩小初始生命${target.minimumInitialHp}缺口，达标后保留来源候选取舍；实际追加增益仍需队伍及以太帷幕条件。${status === 'limited' ? '本次搜索有界。' : ''}`
  const priority = target.priorityStat === 'energyRegen' ? '能量自动回复' : '异常精通'
  if (target.priorityStat === 'source')
    return `按当前有效技能的精确初始攻击准备线比较，达标后保留来源候选取舍；不证明战斗增益已生效。${status === 'limited' ? '本次搜索有界。' : ''}`
  if (status === 'applied')
    return `已按攻击力${target.minimumAttack}前补攻击、达标后优先${priority}比较；仍为候选配装。`
  if (status === 'limited')
    return mixedBranches
      ? `仅在${target.requiredFourPieceSet}四件套候选内按攻击力${target.minimumAttack}后优先${priority}比较；其他物理分支保留普通候选顺序。`
      : `已按攻击力${target.minimumAttack}后优先${priority}比较；本次找到的方案可能仍有更合适的替代。`
  return `当前角色、音擎参数或套装前提不足，未按攻击力${target.minimumAttack}门槛比较，保留普通候选配装。`
}

export function projectCandidatePanelObjective(
  target: CandidatePanelObjectiveTarget,
  panelInput: CandidatePanelInput,
  discs: DriveDisc[],
): CandidatePanelObjective | undefined {
  const projectionInput = panelInputWithKnownMindscape(panelInput, discs)
  if (!projectionInput) return undefined
  const panel =
    target.minimumInitialHp === undefined && !target.requiresPreciseInitialStats
      ? projectOutOfCombatMenuPanel(projectionInput)
      : projectOutOfCombatPanel(projectionInput)
  if (panel.status !== 'ok') return undefined
  if (target.sharpWindow) {
    const { def, critRate, fireDamageBonus, lacerationDamage, anomalyProficiency } = panel.values
    const primary = ['set-34300', 'set-34200'].find(
      (id) => discs.filter((disc) => disc.setId === id).length >= 4,
    )
    if (!primary || fireDamageBonus == null) return undefined
    const setCrit = sunbringerSetCrit(primary, def)
    if (setCrit == null) return undefined
    // The projected menu rate already contains the initial CRIT DMG conversion.
    // Within one four-piece branch, compare only variable sharp factors. No enemy or DPS claim.
    const rate = (critRate + target.sharpWindow.critRate + setCrit) / 100
    const crit = boundedLacerationMultipliers(rate, lacerationDamage / 100)
    const sharp = def * (1 + (fireDamageBonus + target.sharpWindow.fireBonus) / 100) * crit.expected
    return { priorityStat: 'sharp', attackDeficit: 0, anomalyProficiency, sharp }
  }
  if (target.minimumInitialHp !== undefined) {
    if (!Number.isFinite(panel.values.hp)) return undefined
    return {
      attackDeficit: 0,
      hpDeficit: Math.max(0, target.minimumInitialHp - panel.values.hp),
      anomalyProficiency: panel.values.anomalyProficiency,
      priorityStat: 'source',
    }
  }
  return {
    attackDeficit: Math.max(0, target.minimumAttack - panel.values.atk),
    anomalyProficiency: panel.values.anomalyProficiency,
    ...(target.priorityStat === 'source' ? { priorityStat: 'source' as const } : {}),
    ...(target.priorityStat === 'energyRegen'
      ? {
          priorityStat: 'energyRegen' as const,
          energyRegen: panel.values.energyRegen,
        }
      : {}),
  }
}

/** Prepare source-bound panel contributions before generic candidate pruning. */
export function prepareCandidatePanelObjective(
  agentId: string,
  eligible: readonly DriveDisc[],
  panelInput?: CandidatePanelInput,
) {
  const objectiveTarget = getCandidatePanelObjectiveTarget(agentId, panelInput)
  const requestedTarget = objectiveTarget ?? getCandidatePanelPolicy(agentId)
  const wantsPanelObjective = requestedTarget !== null
  const projectPanel =
    objectiveTarget?.minimumInitialHp === undefined && !objectiveTarget?.requiresPreciseInitialStats
      ? projectOutOfCombatMenuPanel
      : projectOutOfCombatPanel
  const sharp = objectiveTarget?.sharpWindow
  const priorityStat = sharp ? 'def' : objectiveTarget?.priorityStat
  const thresholdStat = sharp
    ? 'critRate'
    : objectiveTarget?.minimumInitialHp === undefined
      ? 'atk'
      : 'hp'
  const anchorDiscs = [1, 2, 3, 4, 5, 6].flatMap(
    (slot) => eligible.find((disc) => disc.slot === slot) ?? [],
  )
  const anchorInput = panelInput ? panelInputWithKnownMindscape(panelInput, anchorDiscs) : undefined
  const anchor = objectiveTarget && anchorInput ? projectPanel(anchorInput) : null
  const objectiveEnabled = anchor?.status === 'ok'
  const baseAttack =
    anchor?.trace
      .filter((item) => item.key === thresholdStat && item.operation === 'base')
      .reduce((sum, item) => sum + Number(item.value), 0) ?? 0
  const priorityBase =
    anchor?.trace
      .filter((item) => item.key === priorityStat && item.operation === 'base')
      .reduce((sum, item) => sum + Number(item.value), 0) ?? 0
  const contributions = new Map<string, { attack: number; priority: number }>()
  if (objectiveEnabled && panelInput) {
    for (const disc of eligible) {
      const projectionInput = panelInputWithKnownMindscape(
        panelInput,
        anchorDiscs.map((item) => (item.slot === disc.slot ? disc : item)),
      )
      if (!projectionInput) {
        contributions.clear()
        break
      }
      const panel = projectPanel(projectionInput)
      if (panel.status !== 'ok') {
        contributions.clear()
        break
      }
      const trace = panel.trace.filter((item) => item.source.startsWith(`disc:${disc.id}:`))
      if (sharp) {
        // Count only this disc. A two-piece bonus is applied once on the completed set.
        const sum = (key: 'critRate' | 'critDamage' | 'def') =>
          trace
            .filter((item) => item.key === key)
            .reduce(
              (total, item) =>
                total +
                Number(item.value) * (item.operation === 'percent' ? priorityBase / 100 : 1),
              0,
            )
        contributions.set(disc.id, {
          attack: sum('critRate') + 0.35 * sum('critDamage'),
          priority: sum('def'),
        })
        continue
      }
      contributions.set(disc.id, {
        attack: trace
          .filter((item) => item.key === thresholdStat)
          .reduce(
            (sum, item) =>
              sum + Number(item.value) * (item.operation === 'percent' ? baseAttack / 100 : 1),
            0,
          ),
        priority: trace
          .filter((item) => item.key === priorityStat)
          .reduce(
            (sum, item) =>
              sum + Number(item.value) * (item.operation === 'percent' ? priorityBase / 100 : 1),
            0,
          ),
      })
    }
  }
  const useObjective = objectiveEnabled && contributions.size === eligible.length
  return {
    wantsPanelObjective,
    useObjective,
    contributions,
    baseAttack:
      sharp && anchor?.status === 'ok' && useObjective
        ? anchor.values.critRate -
          anchorDiscs.reduce((n, d) => n + contributions.get(d.id)!.attack, 0) -
          anchor.trace
            .filter((x) => x.source.startsWith('set:') && x.key === 'critRate')
            .reduce((n, x) => n + Number(x.value), 0)
        : baseAttack,
    objectiveTarget,
    requestedTarget,
  }
}
