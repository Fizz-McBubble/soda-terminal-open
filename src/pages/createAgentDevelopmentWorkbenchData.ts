import { discGoal, preferenceOf } from '../accounts/discPreference'
import { savedDiscTarget } from '../accounts/savedDiscTargets'
import { developmentTrainingTargets } from './developmentTrainingTargets'
import type { AccountPlanningDraft } from '../accounts/types'
import type { AccountRoster, RosterAgent } from '../assault/types'
import type { DriveDisc } from '../domain/schemas'
import type { GoldenWorkbenchData } from '../features/agentDevelopmentGolden'
import type { DevelopmentWorkbenchEquipmentDecision } from '../application/publicDevelopmentWorkbenchPresentation'
import type { DevelopmentWorkbenchRoutePresentation } from '../application/publicDevelopmentWorkbenchRoute'
import type { DevelopmentWorkbenchFactsPresentation } from '../application/publicDevelopmentWorkbenchFacts'
import { readSavedAgentComparisonContext } from '../application/readSavedAgentComparisonContext'
import { publicDevelopmentDirectoryCatalog } from '../application/publicDevelopmentDirectoryCatalog'
import { graduationConditionPresentation } from '../features/agentDevelopmentGolden/graduationConditionPresentation'
import { workbenchPanelConditionPresentation } from '../features/agentDevelopmentGolden/workbenchPanelConditions'
import {
  agentCatalog,
  getAgentName,
  getAgentSpecialtyLabel,
  formatDevelopmentEntityText,
  recordedWEngineLabel,
} from '../i18n/localizedRosterNames'
import {
  developmentPanelSummary as currentPanelSummary,
  developmentRecordedDiscFacts,
  uniquePlayerConditionTexts,
} from './agentDevelopmentPublicDisplay'
import { currentIndependentPlans, independentDiscConflicts } from './agentIndependentPlanReferences'
import type { CandidateSnapshot } from './agentDevelopmentCandidateSession'
import type {
  PersonalDevelopmentCandidatesResult,
  PersonalDevelopmentRoute,
} from '../application/publicPersonalDevelopment'
import { agentDevelopmentMainStatDifferences } from './agentDevelopmentMainStatDifferences'
import { getReviewedWorkbenchDiscReference33 } from '../gameDataPacks/reviewedWorkbenchDiscReferences33'
import { candidateDiscRecommendations } from './candidateDiscRecommendations'
import { reviewedSunbringerGraduationGuide } from './sunbringerGraduationGuide'
import { orderTeamMembersForWorkbench } from './workbenchTeamAdvicePresentation'
import { reviewedTeamDiscDirections } from '../gameDataPacks/reviewedTeamDiscConditions'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'
import {
  getCandidateStatLabels,
  getCandidateWEngineLabels,
} from '../application/publicCandidateLabels'
import { teamPlanBuildDirections } from './teamPlanBuildDirections'
import { explicitGuideTeamDiscPrefix } from '../gameDataPacks/reviewedTeamDiscChoice'
import {
  createAgentDevelopmentDecisionGuide,
  createAgentDevelopmentPanelFacts,
  createAgentDevelopmentWarehouseStatus,
} from './agentDevelopmentDecisionGuide'

type DisplaySnapshot = CandidateSnapshot | PersonalDevelopmentCandidatesResult
type Candidate = DisplaySnapshot['candidates'][number]
type CandidateLoadout = Candidate['loadouts'][number]

export function presentAgentDevelopmentGraduationConditions({
  panelConditions,
  engineConditions,
}: {
  panelConditions: readonly string[]
  engineConditions: readonly string[]
}) {
  const presentedPanelConditions = graduationConditionPresentation(panelConditions)
  const panelConditionTexts = new Set(presentedPanelConditions)
  return {
    panelConditions: presentedPanelConditions,
    engineConditions: uniquePlayerConditionTexts(engineConditions).filter(
      (condition) => !panelConditionTexts.has(condition),
    ),
  }
}

export function createAgentDevelopmentWorkbenchData({
  agentId,
  agent,
  roster,
  catalog,
  legacyCatalog,
  equipment,
  routeProjection,
  selectedDiscs,
  planningDrafts,
  activePlanId,
  previousFit,
  accountId,
  requestedPlanId,
  candidateSnapshot,
  candidateSnapshotStale,
  currentCandidateSnapshot,
  selectedCandidateIndex,
  candidates,
  selectedCandidate,
  candidateChoices,
  hasComparablePlan,
  replacementCount,
  analysisRequested,
  savedAgentBuild,
}: {
  agentId: string
  agent: RosterAgent
  roster?: AccountRoster
  catalog: (typeof publicDevelopmentDirectoryCatalog)[number]
  legacyCatalog: (typeof agentCatalog)[number] | undefined
  equipment: DevelopmentWorkbenchEquipmentDecision | null
  routeProjection:
    | DevelopmentWorkbenchRoutePresentation
    | DevelopmentWorkbenchFactsPresentation
    | PersonalDevelopmentRoute
    | null
  selectedDiscs: DriveDisc[]
  planningDrafts: AccountPlanningDraft[]
  previousFit?: GoldenWorkbenchData['warehouseFit']
  activePlanId?: string | null
  accountId: string
  requestedPlanId: string | null
  candidateSnapshot: DisplaySnapshot | null
  candidateSnapshotStale: boolean
  currentCandidateSnapshot: DisplaySnapshot | null
  selectedCandidateIndex: number
  candidates: CandidateSnapshot['candidates']
  selectedCandidate: Candidate | undefined
  candidateLoadout: CandidateLoadout | undefined
  candidateChoices: CandidateLoadout['discs']
  hasComparablePlan: boolean
  replacementCount: number | undefined
  analysisRequested: boolean
  savedAgentBuild: AccountPlanningDraft | undefined
}): GoldenWorkbenchData {
  // Fresh local edits (including explicit unknowns/removal) outrank an older
  // captured route. Only an existing copy link may use its resolved inventory
  // facts; recommended defaults never fill the current equipment slot.
  const linkedEngine =
    !agent.wEngineDetails.id && agent.wEngineCopyId ? equipment?.engine : undefined
  const currentEngineId = agent.wEngineDetails.id || linkedEngine?.currentId
  const currentEngineName =
    recordedWEngineLabel(
      currentEngineId,
      agent.wEngineDetails.name || linkedEngine?.name,
    ) ?? '未记录音擎'
  const targetPanel = equipment?.targetPanel ?? null
  const panelSourceNotes = equipment?.panelSourceNotes ?? []
  const panelProjection = routeProjection?.panel ?? null
  const workbench = routeProjection?.workbench ?? null
  const supportsPotential = equipment?.supportsPotential ?? false
  const recordedEvaluation = routeProjection?.recordedEvaluation ?? null
  const visibleDiscSource: GoldenWorkbenchData['discSource'] = hasComparablePlan
    ? '仓库候选'
    : (workbench?.discSource ?? '未关联实体盘')
  const projectedDiscs = routeProjection?.discFacts
  const visibleDiscs = (
    projectedDiscs &&
    (hasComparablePlan || savedAgentBuild || projectedDiscs.length === selectedDiscs.length)
      ? projectedDiscs
      : developmentRecordedDiscFacts(agentId, selectedDiscs)
  ).map((disc) => ({ ...disc }))
  const discConflicts = independentDiscConflicts(
    currentIndependentPlans(planningDrafts, accountId),
    agentId,
  )
  for (const disc of visibleDiscs) {
    disc.conflicts = discConflicts
      .get(disc.id)
      ?.map((owner) => ({ agentId: owner, name: getAgentName(owner) }))
  }
  const graduationPanel = routeProjection?.graduationPanel ?? []
  const guideEngine = routeProjection?.comparisonTarget?.wEngine
  const currentRefinement = linkedEngine ? linkedEngine.refinement : agent.wEngineDetails.refinement
  const sunbringerGuide = reviewedSunbringerGraduationGuide(
    agentId,
    guideEngine?.engineId ?? currentEngineId,
    guideEngine ? guideEngine.refinement : currentRefinement,
  )
  const recommendation = equipment?.skillRecommendation
  const training = developmentTrainingTargets(
    agent,
    recommendation ?? { skills: [], priorityGroups: [] },
    equipment?.potentialSkillReference ?? undefined,
    equipment?.potential ?? agent.potentialImage,
  )
  const primarySkills = training.skillPriority
  const skillGuidanceEvidence =
    primarySkills.length || recommendation?.priority.length
      ? ('priority_available' as const)
      : equipment?.hasMechanicsWithoutPriority
        ? ('mechanics_without_priority' as const)
        : ('unavailable' as const)
  const mainStats = (equipment?.graduationDisplay.mainStats ?? []).flatMap((stat) => {
    const values = stat.value
      .split(/\s*\/\s*/)
      .filter((value) => value && !value.includes('资料待补齐'))
    return values.length ? [{ ...stat, value: values.join(' / ') }] : []
  })
  const subStats = equipment?.graduationDisplay.subStats
  const visibleSubStats = subStats && !subStats.includes('资料待补齐') ? subStats : ''
  const displayedGraduationTeams = equipment?.graduationTeams ?? []
  const graduationEngines = (equipment?.graduationEngines ?? []).map((engine) => ({
    ...engine,
    name: formatDevelopmentEntityText(engine.name),
    bonus: formatDevelopmentEntityText(engine.bonus),
  }))
  if (sunbringerGuide) {
    graduationEngines.push(
      ...sunbringerGuide.engineAlternatives
        .filter((option) => !graduationEngines.some((engine) => engine.name === option.name))
        .map((option) => ({ ...option, isCurrent: currentEngineId === option.visual?.entityId })),
    )
  }
  const sourceDiscSets = routeProjection?.setRecommendations ?? []
  const workbenchDiscReference = sourceDiscSets.length
    ? getReviewedWorkbenchDiscReference33(agentId, equipment?.potential ?? agent.potentialImage)
    : undefined
  const graduationDiscSets = [
    ...sourceDiscSets,
    ...(workbenchDiscReference?.plans.flatMap((plan, index) =>
      candidateDiscRecommendations([plan]).map((set) => ({
        ...set,
        recommendationConditionHint:
          workbenchDiscReference.planHints?.[index] ?? set.recommendationConditionHint,
      })),
    ) ?? []),
  ]
  const historicalDiscReferences = equipment?.historicalDiscReferences ?? []
  const ownedAgentIds = new Set(
    (roster?.agents ?? [agent]).filter((member) => member.owned).map((member) => member.agentId),
  )
  const graduationTeams = displayedGraduationTeams.map((team) => {
    const ids = [
      ...new Set(
        team.visuals
          .filter((visual) => visual.entityType === 'agent')
          .map(({ entityId }) => entityId),
      ),
    ]
    const [first, second, third] = ids
    const ownedMemberIds: [string, string, string] | undefined =
      ids.length === 3 && first && second && third && ids.every((id) => ownedAgentIds.has(id))
        ? [first, second, third]
        : undefined
    return { ...team, ownedMemberIds }
  })
  const teamDiscDirections = reviewedTeamDiscDirections.flatMap((direction) => {
    const development = direction.development
    if (
      direction.agentId !== agentId ||
      !development ||
      direction.source.targetVersion !== currentVersionProjection.gameVersion
    ) {
      return []
    }
    return direction.exactMemberSets.map((example) => {
      // A support condition may also match another complete, owned recommendation.
      // Do not substitute an arbitrary third Agent into a fixed-trio playstyle.
      const required = direction.requiredMemberIds
      const memberIds =
        (required?.length && !example.every((id) => ownedAgentIds.has(id))
          ? graduationTeams.find(
              ({ ownedMemberIds: ids }) =>
                ids?.includes(agentId) && required.every((id) => ids.includes(id)),
            )?.ownedMemberIds
          : undefined) ?? example
      const choice =
        roster && memberIds.every((id) => ownedAgentIds.has(id))
          ? teamPlanBuildDirections({ memberIds, roster }).find(
              (option) =>
                option.agentId === agentId &&
                (option.directionId === direction.id ||
                  option.directionId === explicitGuideTeamDiscPrefix + direction.id),
            )
          : undefined
      const sets = candidateDiscRecommendations([direction.setPlan])
      const mainStats = Object.entries(direction.mainStats ?? {}).map(([slot, stats]) => ({
        slot: `${slot}号位`,
        value: getCandidateStatLabels(stats, '主词条').join(' / '),
      }))
      const ownEngineId = direction.wEngineIdsByAgentId?.[agentId]
      const ownEngine = ownEngineId
        ? { entityId: ownEngineId, name: getCandidateWEngineLabels([ownEngineId])[0] }
        : undefined
      const engines = Object.entries(direction.wEngineIdsByAgentId ?? {})
        .filter(([id]) => id !== agentId)
        .map(
          ([id, engineId]) => `${getAgentName(id)}携带${getCandidateWEngineLabels([engineId])[0]}`,
        )
      const teammateNames = memberIds.filter((id) => id !== agentId).map(getAgentName)
      const orderedAdviceIds = orderTeamMembersForWorkbench(memberIds)
      return {
        id: `${direction.id}:${memberIds.join('|')}`,
        memberIds,
        title: development.title,
        team: `搭配${teammateNames.join('、')}`,
        sets,
        mainStats,
        engines,
        ownEngine,
        target: development.target,
        note: development.note ?? direction.boundary,
        directionId: explicitGuideTeamDiscPrefix + direction.id,
        selectableDirectionId: choice?.directionId,
        selection: choice
          ? {
              directionId: choice.directionId,
              conditionState: 'met' as const,
              team: {
                memberIds: [...memberIds] as [string, string, string],
                mindscapeById: Object.fromEntries(
                  memberIds.map((id) => [
                    id,
                    roster?.agents.find((member) => member.agentId === id)?.mindscape ?? null,
                  ]),
                ),
                potentialById: Object.fromEntries(
                  memberIds.map((id) => [
                    id,
                    roster?.agents.find((member) => member.agentId === id)?.potentialImage ?? null,
                  ]),
                ),
              },
            }
          : undefined,
        teamAdvice: {
          label: direction.id,
          members: orderedAdviceIds.map(getAgentName).join(' · '),
          ownedMemberIds: choice ? memberIds : undefined,
          visuals: orderedAdviceIds.map((id) => ({
            entityType: 'agent' as const,
            entityId: id,
            name: getAgentName(id),
          })),
        },
      }
    })
  })
  const discSetConditions = equipment?.discSetConditions ?? []
  const presentedConditions = presentAgentDevelopmentGraduationConditions({
    panelConditions: [
      ...new Set([
        ...(targetPanel?.conditions ?? []),
        ...(sunbringerGuide?.conditions ?? []),
        ...(workbench?.slices.currentPanel.facts
          .filter((fact) => graduationPanel.some((target) => target.name === fact.label))
          .flatMap((fact) => fact.targetConditions ?? []) ?? []),
      ]),
    ].filter(
      (condition) =>
        !panelSourceNotes.includes(condition) &&
        !graduationPanel.some(
          (target) => condition.trim() === `${target.name} ${target.value}`.trim(),
        ),
    ),
    engineConditions: equipment?.engineConditions ?? [],
  })
  const warehouseAnalysis = createAgentDevelopmentWarehouseStatus({
    inventoryTransition: selectedCandidate?.inventoryTransition,
    savedInventoryTransition: savedAgentBuild?.candidateWarehouse?.inventoryTransition,
    requested: analysisRequested,
    comparable: hasComparablePlan,
    evaluation: recordedEvaluation,
    replacementCount,
    gap: selectedCandidate?.gaps[0],
  })
  const activeDraft = planningDrafts.find((d) => d.id === activePlanId)
  const storedGoal = discGoal(preferenceOf(agent.discSetGoal))
  const target =
    storedGoal ?? (activeDraft && savedDiscTarget(activeDraft, agentId, accountId, activePlanId))
  return {
    panelScopeKey: JSON.stringify([accountId, agentId]),
    ...(!requestedPlanId ? { discGoalAccount: accountId, discSetGoal: storedGoal } : {}),
    agentId,
    name: legacyCatalog?.[1] ?? catalog.playerName,
    rarity: legacyCatalog?.[4] ?? catalog.rarity ?? '',
    specialty: getAgentSpecialtyLabel(legacyCatalog?.[2] ?? catalog.specialty),
    level: agent.level,
    mindscape: agent.mindscape,
    supportsPotential,
    potential: equipment?.potential ?? agent.potentialImage ?? undefined,
    engine: {
      ...(equipment?.engine ?? {
        detail: '',
        copyLabel: '当前音擎 · 代理人维护共享',
        copyId: null,
        copies: [],
        options: [],
      }),
      name: currentEngineName,
      currentId: currentEngineId || null,
      level: linkedEngine ? linkedEngine.level : agent.wEngineDetails.level,
      refinement: currentRefinement,
      visual:
        currentEngineId && currentEngineName !== '未记录音擎'
          ? { entityId: currentEngineId, name: currentEngineName }
          : undefined,
    },
    skills: [
      ['普', '普攻', agent.skillLevels.basic],
      ['闪', '闪避', agent.skillLevels.dodge],
      ['支', '支援', agent.skillLevels.assist],
      ['特', '特殊', agent.skillLevels.special],
      ['连', '连携', agent.skillLevels.chain],
      ['核', '核心', agent.skillLevels.core],
    ].map(([short, label, value]) => ({
      short: String(short),
      label: String(label),
      value: value as number | null,
    })),
    hasComparablePlan,
    candidatePlanCount: candidates.filter((candidate) => candidate.loadouts[0]?.discs.length === 6)
      .length,
    selectedCandidateRank: selectedCandidateIndex + 1,
    graduation: {
      ...training,
      cinema: equipment?.cinema,
      potentialSkillReference: equipment?.potentialSkillReference ?? undefined,
      panel: sunbringerGuide?.panel ?? graduationPanel,
      panelDirection:
        graduationPanel.length || sunbringerGuide ? undefined : visibleSubStats || undefined,
      panelConditions: workbenchPanelConditionPresentation(presentedConditions.panelConditions),
      panelSourceNotes,
      teams: graduationTeams,
      engines: graduationEngines,
      engineConditions: presentedConditions.engineConditions,
      discs: {
        teamDirections: teamDiscDirections,
        sets: graduationDiscSets,
        historicalReferences: historicalDiscReferences,
        directionNote: graduationDiscSets.length
          ? [
              ...discSetConditions,
              ...(workbenchDiscReference?.primaryNote ? [workbenchDiscReference.primaryNote] : []),
            ].join('；') || undefined
          : undefined,
        unavailableReason: undefined,
        mainStats,
        mainStatAlternatives: sunbringerGuide
          ? [
              ...(equipment?.graduationDisplay.mainStatAlternatives ?? []),
              ...sunbringerGuide.mainStatAlternatives,
            ]
          : equipment?.graduationDisplay.mainStatAlternatives,
        subStats: visibleSubStats,
      },
    },
    decisionGuide: createAgentDevelopmentDecisionGuide({
      level: agent.level,
      mindscape: agent.mindscape,
      currentEngineName,
      discSource: visibleDiscSource,
      skillPriority: primarySkills,
      skillTargetCount: Object.keys(recommendation?.targets ?? {}).length,
      skillGuidanceEvidence,
      engines: graduationEngines,
      discSets: graduationDiscSets,
      teamCount: displayedGraduationTeams.length,
      panelCount: (sunbringerGuide?.panel ?? graduationPanel).length,
      gaps: equipment?.graduationDisplay.gaps ?? [],
      sources: equipment?.graduationDisplay.sources ?? [],
      constraintSources: equipment?.graduationDisplay.constraintSources ?? [],
    }),
    panelFacts: createAgentDevelopmentPanelFacts(
      workbench?.slices.currentPanel.facts ?? [],
      graduationPanel.filter((target) => target.placement !== 'reference'),
    ),
    currentPanel: {
      availability: workbench?.slices.currentPanel.availability ?? 'unavailable',
      summary: currentPanelSummary(panelProjection),
      title: '当前面板',
    },
    valueBenchmark: candidateSnapshot?.valueBenchmarks?.[selectedCandidateIndex]
      ? {
          comparison: candidateSnapshot.valueBenchmarks[selectedCandidateIndex],
          stale: candidateSnapshotStale,
        }
      : undefined,
    warehouseAnalysis,
    candidateDifferences: hasComparablePlan
      ? agentDevelopmentMainStatDifferences(
          currentCandidateSnapshot!.presentation!.recommendedMainStats,
          candidateChoices.map((choice) => choice.disc),
        )
      : [],
    mode: requestedPlanId ? 'saved' : 'current',
    savedPlanId: requestedPlanId ?? undefined,
    comparisonTarget: routeProjection?.comparisonTarget,
    warehouseFit:
      currentCandidateSnapshot?.candidateParametersByRank?.[selectedCandidateIndex + 1]
        ?.warehouseFit ??
      previousFit ??
      (savedAgentBuild
        ? readSavedAgentComparisonContext(savedAgentBuild, agentId).comparisonParameters
            ?.warehouseFit
        : !currentCandidateSnapshot && target
          ? { idleOnly: false, goal: 'graduation', ...preferenceOf(target) }
          : undefined),
    activeDirection:
      currentCandidateSnapshot?.buildIntent?.independentDirection ??
      (savedAgentBuild &&
        readSavedAgentComparisonContext(savedAgentBuild, agentId).comparisonParameters
          ?.independentDirection),
    discSource: visibleDiscSource,
    discs: visibleDiscs,
  }
}
