import { agentCatalog, bangbooCatalog } from '../i18n/localizedRosterNames'
import { currentAssetProjection } from '../gameDataPacks/currentAssetProjection'
import { getCurrentDriveDiscRecommendation } from '../gameDataPacks/currentDriveDiscRecommendationCatalog'
import { getRemielleEquipmentField } from '../gameDataPacks/gameData31RemielleEquipmentIntake'
import { l3TeamRecommendationSeeds } from '../gameDataPacks/l3TeamRecommendationSeedProjection'
import { reviewedReleasedTeamDirections } from '../gameDataPacks/active/releasedTeamGuidance'
import { reviewedTeamOperationDirections } from './reviewedTeamOperationDirections'
import { localizedTeamGuideText } from './reviewedTeamGuideEnglish'
import {
  orderTeamMembersForWorkbench,
  reviewedRotationConditionsForMembers,
} from './workbenchTeamAdvicePresentation'
import { getAppLocale } from '../i18n/locale'
import { localizeTargetConditionEn } from '../i18n/targetPanelConditionsEn'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'
import graduatedTeamScores from '../gameDataPacks/generated/graduated-team-scores.v1.json'
import { getCandidateStatLabels } from '../application/publicCandidateLabels'
import { authorityConsumerRecommendations } from '../application/authorityConsumerRecommendations'
import { presentDiscFactFromChoice } from './discFactPresentation'
import { discFourPieceText, displayDiscMainValue, displayDriveDiscSet } from './publicDiscFacts'
import { createAgentDevelopmentPanelProjection } from './agentDevelopmentPanelProjection'
import { developmentPanelSummary } from './agentDevelopmentPublicDisplay'
import {
  engineRecommendation,
  remielleSignatureBonus,
  resolveWorkbenchRecommendedEngines,
  wEngineVisual,
} from './agentDevelopmentWorkbenchEngines'
import type { DriveDisc } from '../domain/schemas'
import type { AccountDiscChoice } from '../optimizer/optimizeAccountBuilds'
import type { GoldenWorkbenchData } from '../features/agentDevelopmentGolden'

import {
  skillLabels,
  skillPriorityFromDirections,
  skillPriorityWithLegacyFallback,
  skillPrimaryPriorityWithLegacyFallback,
  skillTargetsFromDirections,
} from './agentDevelopmentSkillPriority'

function displayStat(stat: string) {
  return getCandidateStatLabels([stat], '副词条')[0] ?? ''
}

function displaySet(setId: string) {
  return displayDriveDiscSet(setId)
}

function remielleFourPieceEffect() {
  const effect = getRemielleEquipmentField('set-34100.effect.four_piece')?.value
  if (!effect || typeof effect !== 'object' || Array.isArray(effect)) return ''
  const values = effect as {
    anomalyProficiency?: unknown
    lumifluxAnomalyDamagePercent?: unknown
    durationSeconds?: unknown
    offFieldRetention?: unknown
  }
  const proficiency =
    typeof values.anomalyProficiency === 'number' ? `异常精通 +${values.anomalyProficiency}` : null
  const damage =
    typeof values.lumifluxAnomalyDamagePercent === 'number'
      ? `流明属性异常伤害 +${values.lumifluxAnomalyDamagePercent}%`
      : null
  const duration =
    typeof values.durationSeconds === 'number' ? `持续${values.durationSeconds}秒` : null
  const retention = values.offFieldRetention === 'always' ? '后台保留' : null
  return [proficiency, damage, duration, retention].filter(Boolean).join('；')
}

function knownTeamEntities() {
  const agents = [
    ...agentCatalog.map(([stableId, playerName]) => ({ stableId, playerName })),
    ...currentAssetProjection.agents
      .filter((item) => item.releaseState === 'released' && item.accountOwnable)
      .map(({ stableId, playerName }) => ({ stableId, playerName })),
  ]
  const bangboos = [
    ...bangbooCatalog.map(([stableId, playerName]) => ({ stableId, playerName })),
    ...currentAssetProjection.bangboos
      .filter((item) => item.releaseState === 'released' && item.accountOwnable)
      .map(({ stableId, playerName }) => ({ stableId, playerName })),
  ]
  return {
    agentsByName: new Map(agents.map((item) => [item.playerName, item])),
    agentsById: new Map(agents.map((item) => [item.stableId, item])),
    bangboosByName: new Map(bangboos.map((item) => [item.playerName, item])),
    bangboosById: new Map(bangboos.map((item) => [item.stableId, item])),
  }
}

type AuthorityTeamRecommendation = Pick<
  ReturnType<typeof authorityConsumerRecommendations>[number],
  'candidateId' | 'memberIds' | 'bangbooId'
> & {
  teamRating?: { ratingBand?: string; confidence?: string }
  mainstreamRecognition?: { historicalReferenceOnly?: boolean; conditions?: readonly string[] }
}

const defaultGraduatedTeams = (() => {
  const rowsByPlayId = new Map(graduatedTeamScores.rows.map((row) => [row.playId, row]))
  const byMembers = new Map<
    string,
    {
      playId: string
      members: string
      memberIds: string[]
      band: string
      score: number
      group: number
    }
  >()
  for (const entry of graduatedTeamScores.defaultPlays ?? []) {
    const row = rowsByPlayId.get(entry.playId)
    if (!row || row.members !== entry.members) continue
    byMembers.set(entry.members, {
      playId: entry.playId,
      members: entry.members,
      memberIds: entry.members.split('|'),
      band: row.band,
      score: row.score,
      group: row.group,
    })
  }
  const ordered = [...byMembers.values()].sort(
    (left, right) => left.group - right.group || left.members.localeCompare(right.members),
  )
  return { byMembers, ordered }
})()

function teamDirectionsFromAuthority(
  agentId: string,
  recommendations: readonly AuthorityTeamRecommendation[],
) {
  const { agentsById, bangboosById } = knownTeamEntities()
  const seenExactTeams = new Set<string>()
  const deduped = recommendations
    .filter((recommendation) => recommendation.memberIds.includes(agentId))
    .filter((recommendation) => {
      const exactKey = `${[...recommendation.memberIds].toSorted().join('|')}:${recommendation.bangbooId ?? ''}`
      if (seenExactTeams.has(exactKey)) return false
      seenExactTeams.add(exactKey)
      return true
    })
    .filter(
      (recommendation) =>
        recommendation.memberIds.length === 3 &&
        recommendation.memberIds.every((memberId) => agentsById.has(memberId)) &&
        (!recommendation.bangbooId || bangboosById.has(recommendation.bangbooId)),
    )
    .map((recommendation, originalIndex) => ({
      recommendation,
      originalIndex,
      calibrated: defaultGraduatedTeams.byMembers.get(
        [...recommendation.memberIds].toSorted().join('|'),
      ),
    }))
    .sort(
      (left, right) =>
        (left.calibrated?.group ?? Number.POSITIVE_INFINITY) -
          (right.calibrated?.group ?? Number.POSITIVE_INFINITY) ||
        left.originalIndex - right.originalIndex,
    )
  const locale = getAppLocale()
  return deduped.slice(0, 3).map(({ recommendation, calibrated }, index) => {
    const orderedIds = orderTeamMembersForWorkbench(recommendation.memberIds, calibrated?.playId)
    const members = orderedIds.map((memberId) => agentsById.get(memberId)!)
    const bangboo = recommendation.bangbooId
      ? bangboosById.get(recommendation.bangbooId)!
      : undefined
    const explicitBand =
      recommendation.teamRating?.ratingBand &&
      recommendation.teamRating.ratingBand !== 'Experimental' &&
      recommendation.teamRating.confidence !== 'experimental'
        ? recommendation.teamRating.ratingBand
        : null
    const calibratedMatch =
      !recommendation.mainstreamRecognition?.historicalReferenceOnly &&
      calibrated &&
      explicitBand === calibrated.band
    const calibratedNote = calibratedMatch
      ? `队伍参考评级 ${calibrated.band} · ${calibrated.score} 分。`
      : explicitBand
        ? `队伍参考评级 ${explicitBand}。`
        : '强度尚未验证，不参与强弱比较。'
    const historicalReferenceOnly = Boolean(
      recommendation.mainstreamRecognition?.historicalReferenceOnly,
    )
    return {
      label: `当前账户配队 ${index + 1}`,
      source: 'account' as const,
      rating: calibratedMatch
        ? {
            kind: 'account' as const,
            band: calibrated.band,
            score: calibrated.score,
            historicalReferenceOnly,
          }
        : explicitBand
          ? { kind: 'account' as const, band: explicitBand, historicalReferenceOnly }
          : { kind: 'unverified' as const, historicalReferenceOnly },
      note: [
        calibratedNote,
        historicalReferenceOnly ? '该搭配源自较早版本参考，当前适用性需要重新核对。' : undefined,
      ]
        .filter(Boolean)
        .join(' '),
      conditions: [
        ...new Set(
          (recommendation.mainstreamRecognition?.conditions ?? []).map((text) => {
            const guided = localizedTeamGuideText(text, locale)
            return locale === 'en' ? localizeTargetConditionEn(guided) : guided
          }),
        ),
      ],
      members: [
        ...members.map((member) => member.playerName),
        bangboo ? `邦布：${bangboo.playerName}` : undefined,
      ]
        .filter(Boolean)
        .join(' · '),
      visuals: [
        ...members.map((member) => ({
          entityType: 'agent' as const,
          entityId: member.stableId,
          name: member.playerName,
        })),
        ...(bangboo
          ? [
              {
                entityType: 'bangboo' as const,
                entityId: bangboo.stableId,
                name: bangboo.playerName,
              },
            ]
          : []),
      ],
    }
  })
}

function teamDirectionsFromGraduatedCatalog(agentId: string) {
  const { agentsById } = knownTeamEntities()
  return defaultGraduatedTeams.ordered
    .filter(
      (team) =>
        team.memberIds.includes(agentId) &&
        team.memberIds.every((memberId) => agentsById.has(memberId)),
    )
    .slice(0, 3)
    .map((team, index) => {
      const orderedIds = orderTeamMembersForWorkbench(team.memberIds, team.playId)
      const members = orderedIds.map((memberId) => agentsById.get(memberId)!)
      return {
        label: `毕业配队 ${index + 1}`,
        source: 'catalog' as const,
        rating: { kind: 'catalog' as const, band: team.band, score: team.score },
        note: `标准成型评级 ${team.band} · ${team.score} 分。`,
        conditions: [],
        members: members.map((member) => member.playerName).join(' · '),
        visuals: members.map((member) => ({
          entityType: 'agent' as const,
          entityId: member.stableId,
          name: member.playerName,
        })),
      }
    })
}

function teamDirectionsFromProfile(agentId: string, directions: readonly string[]) {
  const { agentsById } = knownTeamEntities()
  // Conditions may mention alternatives or other characters. Preserve the text
  // without inferring identities from it.
  const profileDirections = directions.slice(0, 3).map((direction, index) => ({
    label: `推荐配队 ${index + 1}`,
    members: direction,
    visuals: [],
  }))
  if (profileDirections.length) return profileDirections

  // A separately adopted seed can supply explicitly identified members when
  // there is no profile direction to preserve.
  const sourcedDirections = l3TeamRecommendationSeeds
    .filter(
      (seed) =>
        seed.terminal === 'current_limited' &&
        seed.member_stable_ids.includes(agentId) &&
        seed.member_stable_ids.every((memberId) => agentsById.has(memberId)),
    )
    .slice(0, 3)
    .map((seed, index) => ({
      label: `产品配队参考 ${index + 1}`,
      members: seed.members_original.join(' · '),
      visuals: seed.member_stable_ids
        .filter((memberId) => memberId !== agentId)
        .map((memberId) => agentsById.get(memberId)!)
        .map((member) => ({
          entityType: 'agent' as const,
          entityId: member.stableId,
          name: member.playerName,
        })),
    }))
  return sourcedDirections.length ? sourcedDirections : profileDirections
}

function graduationTeamDirections(
  agentId: string,
  authorityRecommendations: readonly AuthorityTeamRecommendation[],
  profileDirections: readonly string[],
): GoldenWorkbenchData['graduation']['teams'] {
  const accountTeams = teamDirectionsFromAuthority(agentId, authorityRecommendations)
  const teams: GoldenWorkbenchData['graduation']['teams'] = accountTeams.length
    ? accountTeams
    : teamDirectionsFromGraduatedCatalog(agentId)
  const { agentsById } = knownTeamEntities()
  const exactKey = (ids: readonly string[]) => [...ids].sort().join('|')
  const existing = new Map(
    teams.map((team, index) => [
      exactKey(
        team.visuals
          .filter((visual) => visual.entityType === 'agent')
          .map((visual) => visual.entityId),
      ),
      index,
    ]),
  )
  const version = currentVersionProjection.gameVersion
  const locale = getAppLocale()
  const reviewed = [
    ...reviewedReleasedTeamDirections(version).map((row) => ({
      ...row,
      conditions: row.conditions.map((text) => localizedTeamGuideText(text, locale)),
    })),
    ...reviewedTeamOperationDirections
      .filter((row) => row.gameVersion === version)
      .map((row) => ({
        memberIds: row.memberIds,
        conditions: (row.workbenchCaution
          ? [row.workbenchSummary, row.workbenchCaution]
          : [row.workbenchSummary]
        ).map((text) => localizedTeamGuideText(text, locale)),
        replacesWorkbenchConditions: true,
      })),
  ]
  let added = 0
  for (const team of reviewed) {
    if (!team.memberIds.includes(agentId) || !team.memberIds.every((id) => agentsById.has(id)))
      continue
    const key = exactKey(team.memberIds)
    const index = existing.get(key)
    if (index !== undefined) {
      const previous = teams[index]!
      const conditions =
        'replacesWorkbenchConditions' in team
          ? team.conditions
          : [...new Set([...(previous.conditions ?? []), ...team.conditions])]
      teams[index] = { ...previous, conditions }
      continue
    }
    const orderedIds = orderTeamMembersForWorkbench(team.memberIds)
    const members = orderedIds.map((id) => agentsById.get(id)!)
    existing.set(key, teams.length)
    teams.push({
      label: `攻略配队 ${++added}`,
      source: 'guide' as const,
      note: '',
      conditions: team.conditions,
      members: members.map((member) => member.playerName).join(' · '),
      visuals: members.map((member) => ({
        entityType: 'agent',
        entityId: member.stableId,
        name: member.playerName,
      })),
    })
  }
  const enriched = teams.map((team) => {
    if (team.conditions?.length) return team
    const memberIds = team.visuals
      .filter((visual) => visual.entityType === 'agent')
      .map((visual) => visual.entityId)
    if (memberIds.length !== 3) return team
    const calibrated = defaultGraduatedTeams.byMembers.get(exactKey(memberIds))
    const fallbackConditions = reviewedRotationConditionsForMembers(
      memberIds,
      calibrated?.playId,
      locale,
    )
    return fallbackConditions.length ? { ...team, conditions: fallbackConditions } : team
  })
  return enriched.length ? enriched : teamDirectionsFromProfile(agentId, profileDirections)
}

function discSetRecommendation(setId: string) {
  const set = getCurrentDriveDiscRecommendation(setId)
  const currentVisualSet = currentAssetProjection.driveDiscSets.find(
    (item) => item.stableId === setId && item.releaseState === 'released',
  )
  return {
    entityId: set?.id ?? currentVisualSet?.stableId ?? '',
    name: set?.name ?? displayDriveDiscSet(setId),
    twoPieceEffect: set?.twoPieceEffect ?? '',
    fourPieceEffect: discFourPieceText(setId, set?.fourPieceEffect),
  }
}

function discFactFromChoice(
  agentId: string,
  choice: AccountDiscChoice | null,
  disc: DriveDisc,
  _source: GoldenWorkbenchData['discSource'] | '已保存方案',
) {
  // Source provenance belongs to the section heading, not the numerical stat slot.
  void _source
  const set = displayDriveDiscSet(disc.setId)
  return presentDiscFactFromChoice({
    agentId,
    choice,
    disc,
    set,
    mainValue: displayDiscMainValue(disc),
  })
}
function currentPanelSummary(projection: ReturnType<typeof createAgentDevelopmentPanelProjection>) {
  return developmentPanelSummary(projection)
}
export type { WorkbenchEngineRecommendation } from './agentDevelopmentWorkbenchEngines'
export {
  currentPanelSummary,
  discFactFromChoice,
  discSetRecommendation,
  displaySet,
  displayStat,
  engineRecommendation,
  graduationTeamDirections,
  remielleFourPieceEffect,
  remielleSignatureBonus,
  resolveWorkbenchRecommendedEngines,
  skillLabels,
  skillPriorityFromDirections,
  skillPriorityWithLegacyFallback,
  skillPrimaryPriorityWithLegacyFallback,
  skillTargetsFromDirections,
  teamDirectionsFromAuthority,
  teamDirectionsFromProfile,
  wEngineVisual,
}
