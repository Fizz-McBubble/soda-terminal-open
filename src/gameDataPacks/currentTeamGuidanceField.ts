import buildContinuity33 from './data/reviewed-build-field-continuity.3.3.json'
import { currentScopeManifest } from './currentScopeManifest'
import type { AgentProfileField } from './agentProfile'
import { currentTeamArchetypeProjection } from './currentTeamArchetypeProjection'
import { currentVersionProjection } from './currentVersionProjection'
import { currentVersionAdoption32 } from './currentVersionAdoption32'
import { stableContentHash } from './types'
import { currentReviewedTeamSourceDirections } from './reviewedTeamSourceDirections'

// Source observations belong to the frozen review version. Build the member index
// once per catalog, never per Agent, roster or screen.
type Directions = ReturnType<typeof currentReviewedTeamSourceDirections>
const directionsByVersion = new Map<string, Map<string, Directions[number][]>>()
function directionsForAgent(version: string, agentId: string): Directions {
  let byAgent = directionsByVersion.get(version)
  if (!byAgent) {
    byAgent = new Map()
    for (const direction of currentReviewedTeamSourceDirections(version)) {
      for (const id of direction.memberIds) {
        const rows = byAgent.get(id) ?? []
        rows.push(direction)
        byAgent.set(id, rows)
      }
    }
    directionsByVersion.set(version, byAgent)
  }
  return byAgent.get(agentId) ?? []
}

/** Reuse the adopted team source, not account-dependent rankings or a page-local fallback. */
export function currentTeamGuidanceField(agentId: string): AgentProfileField | undefined {
  // Source review remains 3.2 for the exact frozen actors; authority owns the separate 3.3 target review.
  const sourceReviewVersion =
    (currentVersionProjection.gameVersion === '3.3' ||
      currentVersionProjection.gameVersion === '3.4') &&
    buildContinuity33.formulaBindings.some((row) => row.agentId === agentId)
      ? '3.2'
      : currentVersionProjection.gameVersion
  const released = currentScopeManifest.entries.filter(
    (entry) => entry.releaseState === 'released' && entry.accountOwnable,
  )
  const releasedAgents = new Set(
    released.filter((entry) => entry.domain === 'agent').map((entry) => entry.stableId),
  )
  const bangboos = new Map(
    released
      .filter((entry) => entry.domain === 'bangboo')
      .map((entry) => [entry.stableId, entry.displayName]),
  )
  const agentNames = new Map(
    released
      .filter((entry) => entry.domain === 'agent')
      .map((entry) => [entry.stableId, entry.displayName]),
  )
  const retainedTeams = currentTeamArchetypeProjection.archetypes.filter(
    (team) =>
      (team.gameVersion === sourceReviewVersion ||
        (sourceReviewVersion === currentVersionAdoption32.gameVersion &&
          team.gameVersion === currentVersionAdoption32.legacyFieldAuthority.gameVersion)) &&
      team.releaseState === 'released' &&
      team.members.some((member) => member.agentId === agentId) &&
      team.members.every((member) => releasedAgents.has(member.agentId)) &&
      bangboos.has(team.bangbooId) &&
      team.sources.some((source) => source.layer === 'guide' && source.status === 'candidate'),
  )
  const allDirections = directionsForAgent(sourceReviewVersion, agentId)
  const currentDirections = allDirections.filter((direction) =>
    direction.sourceRefs.some(
      (source) =>
        source.verificationStatus === 'reviewed_exact_team_current_32' ||
        (source.sourceVersion === sourceReviewVersion &&
          source.observationRole !== 'author_comparison_setup' &&
          source.verificationStatus !== 'historical_membership_reference'),
    ),
  )
  const currentTeams = retainedTeams.filter((team) => team.gameVersion === sourceReviewVersion)
  // A historical archetype must not shadow a separately reviewed current trio.
  // The complete historical catalogue remains in BOX's source-direction reader.
  const hasCurrentGuidance = currentDirections.length > 0 || currentTeams.length > 0
  const teams = hasCurrentGuidance ? currentTeams : retainedTeams
  const existingKeys = new Set(
    teams.map((team) =>
      team.members
        .map((member) => member.agentId)
        .sort()
        .join('|'),
    ),
  )
  const isHistoricalReference = (direction: (typeof allDirections)[number]) =>
    direction.sourceRefs.length > 0 &&
    direction.sourceRefs.every(
      (ref) => ref.verificationStatus === 'historical_membership_reference',
    )
  const hasRetainedTeams = teams.some((team) => team.gameVersion !== sourceReviewVersion)
  // Preserve current profile guidance. Historical fallback is used only when
  // current guidance is absent; BOX retains the complete source catalogue.
  const directions = (hasCurrentGuidance ? currentDirections : allDirections)
    .filter((direction) => !existingKeys.has([...direction.memberIds].sort().join('|')))
    .map((direction) => {
      if (!hasCurrentGuidance) return direction
      const sourceRefs = direction.sourceRefs.filter(
        (source) => source.observationRole !== 'author_comparison_setup',
      )
      return {
        ...direction,
        sourceRefs,
        conditions: direction.conditionsBySourceId
          ? [
              ...new Set(
                sourceRefs.flatMap((source) => direction.conditionsBySourceId![source.id] ?? []),
              ),
            ]
          : direction.conditions,
      }
    })
  if (!teams.length && !directions.length) return undefined
  const sources = new Map(
    teams.flatMap((team) => team.sources.map((source) => [source.id, source] as const)),
  )
  const conditions = [
    ...new Set([
      ...teams.flatMap((team) => team.prerequisites),
      ...directions.flatMap((direction) => direction.conditions),
    ]),
  ]
  const sourceVersions = new Set([
    ...[...sources.values()].map((source) => source.version),
    ...directions.flatMap((direction) =>
      direction.sourceRefs.map((source) => source.sourceVersion),
    ),
  ])
  return {
    group: 'build_guidance',
    path: 'build.team_bangboo_scenario',
    value: [
      ...teams.map((team) => {
        const members = team.members.map((member) => agentNames.get(member.agentId)).join('、')
        const bangboo = bangboos.get(team.bangbooId)!
        const prefix = team.gameVersion !== sourceReviewVersion ? '历史攻略参考：' : ''
        return `${prefix}${members}；邦布：${bangboo}。${team.prerequisites.join('；')}。适用：${team.scenarios.join('、')}。`
      }),
      ...directions.map((direction) => {
        const prefix = isHistoricalReference(direction) ? '历史攻略参考：' : ''
        const choices = (direction.sourceBangbooOptionIds ?? [])
          .map((id) => bangboos.get(id))
          .filter(Boolean)
        const bangbooText = choices.length
          ? `攻略可选邦布：${choices.join('、')}，额外能力需另行核对。`
          : '邦布需按队伍条件选择。'
        return `${prefix}${direction.memberIds.map((id) => agentNames.get(id)).join('、')}；${bangbooText}${direction.conditions.join('；')}`
      }),
    ],
    status: 'candidate',
    gameVersion: hasRetainedTeams
      ? currentVersionAdoption32.legacyFieldAuthority.gameVersion
      : sourceReviewVersion,
    originalSourceVersion: sourceVersions.size === 1 ? [...sourceVersions][0]! : null,
    lastChangeVersion: teams.length
      ? currentTeamArchetypeProjection.gameVersion
      : sourceReviewVersion,
    currentApplicability:
      hasRetainedTeams || directions.some(isHistoricalReference) ? 'unknown' : 'continuous',
    sourceRefs: [
      ...[...sources.values()].map((source) => ({
        id: source.id,
        url: source.url,
        sourceVersion: source.version,
        checkedAt: source.updatedAt,
        contentHash: stableContentHash({
          source,
          teams: teams.filter((team) => team.sources.some((ref) => ref.id === source.id)),
        }),
        licenseBoundary: '已采用队伍来源的最小事实投影，不复制原文或媒体，不提升为精确强度。',
      })),
      ...directions.flatMap((direction) =>
        direction.sourceRefs.map((source) => ({
          ...source,
          licenseBoundary: '已审阅配队的最小成员事实；不复制整篇攻略，不提供强度或邦布默认。',
        })),
      ),
    ],
    verifiedAt:
      [
        ...[...sources.values()].map((source) => source.updatedAt),
        ...directions.flatMap((direction) => direction.sourceRefs.map((ref) => ref.checkedAt)),
      ]
        .sort()
        .at(-1) ?? null,
    conflict: null,
    conditions,
    reason:
      '与队伍分析共用已审阅的三人搭配来源；已有邦布与场景条件保留，不把缺少这些条件当作没有队伍指导。',
  }
}
