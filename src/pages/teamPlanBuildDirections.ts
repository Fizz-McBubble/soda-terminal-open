import { targetTeamBuildDirectionConditions } from '../application/targetTeamEffectivePotentialConditions'
import type { CoreWarehouse } from '../accounts/coreWarehouse'
import { resolveWEngine } from '../decision/wEngineResolver'
import { getAgentName } from '../i18n/localizedRosterNames'
import { resolveDriveDiscSetName, resolveWEngineName } from '../i18n/entityDictionary'
import { secondarySurfaceText } from './secondarySurfaceCopy'
import type { TargetTeamWarehouseFitQueryResult } from '../application/calculationQueryContract'
import { candidateLoadoutMatchesSetPlan } from '../optimizer/candidateWarehouseAlternativeRanking'
import { findReviewedTeamLoadoutReference } from '../gameDataPacks/currentReviewedTeamLoadoutReferences'
import { getCandidateWarehouseConstraintForTeam } from '../gameDataPacks/candidateWarehouseConstraints'
import {
  explicitGuideTeamDiscPrefix,
  ratedTeamDiscDirectionId,
  reviewedRatingMatchesSetPlan,
} from '../gameDataPacks/reviewedTeamDiscChoice'
import {
  resolveReviewedTeamDiscDirections,
  reviewedTeamDiscDirections,
  sunbringerRinaPenetrationDirectionId,
} from '../gameDataPacks/reviewedTeamDiscConditions'
import {
  getCandidateSetLabels,
  getCandidateWEngineLabels,
} from '../application/publicCandidateLabels'

const comparisonNotes: Readonly<Record<string, string>> = {
  'miyoushe-79904588-sunbringer-robin-rina-penetration':
    '同副词条投入、180秒战斗倒计时。穿透套相比星之碑，低防御场伤害低约0.5%，高防御场高约2.3%。',
  'miyoushe-79908448-roxy-robin-sunbringer-bloodwing':
    '同副词条投入和出招顺序，按180秒战斗倒计时模拟。两场赤翼夜曲四件的整队伤害均比静听嘉音四件高约7.2%。',
}

const explicitPlaystyleTitles: Readonly<Record<string, string>> = {
  'miyoushe-77017654-miyabi-remielle-yanagi-experimental': '精通异常配装',
}

const displaySet = (id: string) => resolveDriveDiscSetName(id, getCandidateSetLabels([id])[0] ?? id)
const displayEngine = (id: string) =>
  resolveWEngineName(id, getCandidateWEngineLabels([id])[0] ?? id)

export function teamPlanBuildDirections(
  input: Omit<
    Parameters<typeof targetTeamBuildDirectionConditions>[0],
    'developmentTeamDirection'
  > & {
    ratedTeamPlayId?: string | null
  },
) {
  const { memberIds, ratedTeamPlayId } = input
  const reference = findReviewedTeamLoadoutReference(memberIds, ratedTeamPlayId ?? undefined)
  const referenceEngines: Readonly<Record<string, string | undefined>> | undefined =
    reference?.engines
  const conditions = targetTeamBuildDirectionConditions(input)
  return memberIds.flatMap((agentId) => {
    const name = getAgentName(agentId)
    const pair = reference?.pairs.find((item) => item.agentId === agentId)
    const defaultActiveIds = new Set(
      resolveReviewedTeamDiscDirections(agentId, { ...conditions, memberIds }).map(
        (item) => item.id,
      ),
    )
    const guides = reviewedTeamDiscDirections.flatMap((direction) => {
      if (direction.agentId !== agentId) return []
      const resolved = (directionId: string) => ({
        ...conditions,
        memberIds,
        selectedDirectionIdByAgentId: {
          ...conditions.selectedDirectionIdByAgentId,
          [agentId]: directionId,
        },
      })
      const [match] = resolveReviewedTeamDiscDirections(agentId, resolved(direction.id))
      if (!match) return []
      const engines = Object.entries(match.wEngineIdsByAgentId ?? {})
      const different =
        (pair && !reviewedRatingMatchesSetPlan(pair, match.setPlan)) ||
        engines.some(([id, engineId]) => referenceEngines?.[id] !== engineId)
      if (pair && !different && !direction.requiresExplicitSelection) return []
      // Automatic team directions that are already exclusively active under the default
      // recommendation (no explicit opt-in, no merged base plans, no conflicting rating pair)
      // must not appear in the dropdown as duplicate "Guide Build" choices.
      if (
        !direction.requiresExplicitSelection &&
        !direction.retainBasePlans &&
        !different &&
        defaultActiveIds.has(direction.id)
      ) {
        return []
      }
      const directionId = explicitGuideTeamDiscPrefix + direction.id
      const constraint = getCandidateWarehouseConstraintForTeam(agentId, resolved(directionId))
      if (constraint?.reviewedTeamDirectionId !== directionId) return []
      // Directions that alter main-stat / graduation conditions (e.g. Sunbringer 32% PEN in
      // Rina teams, Miyabi anomaly, M1/M2 playstyle shifts) are opt-in Special Playstyles
      // so they never override a player's higher-substat standard set automatically.
      // Pure support-set swaps with unconditional team gain (Roxy/Trigger Bloodwing, +7.2%)
      // are Team Standard and auto-apply on entry.
      const changesGraduationCondition = Boolean(direction.mainStats || direction.development)
      const preferredForTeam = Boolean(
        direction.requiresExplicitSelection && pair && !different && !changesGraduationCondition,
      )
      const rawPlaystyleTitle =
        direction.development?.title ?? explicitPlaystyleTitles[direction.id]
      const playstyleTitle = rawPlaystyleTitle ? secondarySurfaceText(rawPlaystyleTitle) : undefined
      const primarySetsLabel = [...match.setPlan.primarySetIds].map(displaySet).join(' / ')
      const engineLabels = engines.map(
        ([id, engineId]) => `${getAgentName(id)}・${displayEngine(engineId)}`,
      )
      const label = preferredForTeam
        ? [secondarySurfaceText('本队标准'), primarySetsLabel].join(' · ')
        : playstyleTitle
          ? playstyleTitle
          : direction.requiresExplicitSelection
            ? [primarySetsLabel, ...engineLabels].join(' · ')
            : [name, secondarySurfaceText('攻略配装'), primarySetsLabel, ...engineLabels].join(
                ' · ',
              )
      return [
        {
          agentId,
          directionId,
          label,
          note: comparisonNotes[direction.id] ?? match.boundary,
          different,
          preferredForTeam,
        },
      ]
    })
    const rated =
      reference && pair && guides.some((guide) => guide.different)
        ? [
            {
              agentId,
              directionId: ratedTeamDiscDirectionId(reference),
              label: `${name} · ${secondarySurfaceText('评级实装')} · ${displaySet(pair.four)}`,
              note: undefined,
              preferredForTeam: false,
            },
          ]
        : []
    return [...rated, ...guides]
  })
}

export function preferredTeamPlanBuildDirection(
  directions: ReturnType<typeof teamPlanBuildDirections>,
) {
  return directions.find((direction) => direction.preferredForTeam)
}

export function teamPlanPlaystylePrompt(
  directions: ReturnType<typeof teamPlanBuildDirections>,
  roster: CoreWarehouse['roster'],
  selection?: { agentId: string; directionId: string },
) {
  const targetDirectionId = explicitGuideTeamDiscPrefix + sunbringerRinaPenetrationDirectionId
  const target = directions.find(
    (direction) =>
      direction.agentId === 'agent-sunbringer' && direction.directionId === targetDirectionId,
  )
  if (!target) return null
  if (selection?.agentId === target.agentId && selection.directionId === target.directionId) {
    return null
  }
  const rina = roster.agents.find((agent) => agent.agentId === 'agent-rina' && agent.owned)
  if (!rina || (rina.mindscape ?? 0) < 1) return null
  const rinaEngineId =
    resolveWEngine({
      agent: rina,
      legacyWEngines: roster.wEngines,
    }).current?.engineId ?? rina.wEngineDetails.id
  if (rinaEngineId !== 'wengine-14121') return null
  return {
    direction: target,
    label: secondarySurfaceText('丽娜 1影+专武 · 试配穿透配装'),
    tooltip: secondarySurfaceText(
      '当前丽娜已达 1 影并装备啜泣摇篮，点击可切换「穿透配装」对比你仓库的 32 穿方案。',
    ),
  }
}

export function teamPlanBuildDirectionFailure(fit: TargetTeamWarehouseFitQueryResult) {
  const selection = fit.developmentTeamDirection
  if (!selection) return null
  // The build owner can have six discs while taking another member's only legal slot.
  const missing = fit.memberIds?.find(
    (id) => fit.warehousePlan.loadouts.find((row) => row.agentId === id)?.discs.length !== 6,
  )
  if (missing)
    return secondarySurfaceText('{0}缺少合适的驱动盘，已保留原配装。', [getAgentName(missing)])
  const sourceId = selection.directionId.startsWith(explicitGuideTeamDiscPrefix)
    ? selection.directionId.slice(explicitGuideTeamDiscPrefix.length)
    : selection.directionId
  const source = reviewedTeamDiscDirections.find(
    (entry) => entry.id === sourceId && entry.agentId === selection.agentId,
  )
  if (!source) return null
  const loadout = fit.warehousePlan.loadouts.find((entry) => entry.agentId === selection.agentId)
  if (
    candidateLoadoutMatchesSetPlan(loadout, source.setPlan) &&
    Object.entries(source.mainStats ?? {}).every(([slot, stats]) =>
      loadout?.discs.some(
        ({ disc }) => disc.slot === Number(slot) && stats.includes(disc.mainStat),
      ),
    )
  )
    return null
  return secondarySurfaceText('{0}暂无符合所选套装与主词条的六张盘，请切换配装或补充对应驱动盘。', [
    getAgentName(selection.agentId),
  ])
}

/** Both plans must belong to the same live analysis. Compare the actual 18 slots,
 * never the build scores of two profiles with different stat weights. */
export function teamPlanDiscChanges(
  base: TargetTeamWarehouseFitQueryResult | undefined,
  selected: TargetTeamWarehouseFitQueryResult | undefined,
) {
  const choice = selected?.developmentTeamDirection
  if (
    !base ||
    !selected ||
    !choice ||
    base.developmentTeamDirection ||
    !base.candidateId ||
    base.candidateId !== selected.candidateId ||
    base.savedPlanReplay ||
    selected.savedPlanReplay ||
    base.scenarioIdentity !== selected.scenarioIdentity ||
    teamPlanBuildDirectionFailure(selected)
  )
    return null

  function assignments(fit: TargetTeamWarehouseFitQueryResult) {
    const ids = new Set<string>()
    const byMember = new Map<string, Map<number, string>>()
    for (const { agentId, discs } of fit.warehousePlan.loadouts) {
      const slots = new Map<number, string>()
      for (const { disc } of discs) {
        if (!disc.id || ids.has(disc.id) || slots.has(disc.slot)) return null
        ids.add(disc.id)
        slots.set(disc.slot, disc.id)
      }
      if (slots.size !== 6 || byMember.has(agentId)) return null
      byMember.set(agentId, slots)
    }
    return byMember.size === 3 ? byMember : null
  }
  const previous = assignments(base)
  const current = assignments(selected)
  if (!previous || !current || !current.has(choice.agentId)) return null
  const changes = []
  for (const [agentId, slots] of current) {
    const before = previous.get(agentId)
    if (!before) return null
    const changed = [...slots.keys()].filter((slot) => before.get(slot) !== slots.get(slot)).sort()
    if (changed.length) changes.push(getAgentName(agentId) + ' ' + changed.join('/'))
  }
  return changes.length
    ? secondarySurfaceText('与推荐配装相比，换盘号位为 {0}。', [changes.join(' · ')])
    : secondarySurfaceText('与推荐配装使用相同的18张盘。')
}
