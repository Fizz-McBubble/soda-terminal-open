import {
  getCurrentBuildAuthorityProfile as readAuthority,
  getCurrentBuildTargetPanel as readPanel,
} from './currentBuildAuthority'
import { getAgentProfile, getProjectedBuildKnowledgeProfile as readProfile } from './agentProfile'
import { projectBuildKnowledgeProfile, strings } from './agentProfileBuildKnowledgeProjection'
import type { AgentProfileField } from './agentProfile'
import { currentScopeManifest } from './currentScopeManifest'
import { currentTeamGuidanceField } from './currentTeamGuidanceField'
import { currentVersionProjection } from './currentVersionProjection'
import { reviewedReleasedTeamDirections } from './active/releasedTeamGuidance'
import { stableContentHash } from './types'
import reviewed from './data/reviewed-severian-build-guidance.3.3.json'
import phoenix from './data/reviewed-phoenix-build-guidance.3.3.json'
import { reviewedRemielleBuildReference33 } from './reviewedRemielleBuildReference33'
import { reviewedDevelopmentSource34 } from './reviewedDevelopmentFacts34'

import {
  correctSeverianConditions,
  severianSignatureCritCondition,
  severianSignatureMenuCritTarget,
} from './severianPlayerConditions33'

function reviewedPanel<
  T extends {
    value: unknown
    sourceRefs: readonly { id: string }[]
    conditions: readonly string[]
  },
>(panel: T, context?: Parameters<typeof readPanel>[1]) {
  const conditions = correctSeverianConditions(panel.conditions)
  const signature = severianSignatureCritCondition(context?.engineId, context?.engineRefinement)
  if (signature) conditions.push(signature)
  return { ...panel, conditions }
}

function reviewedDevelopmentPanel34(agentId: string, context?: Parameters<typeof readPanel>[1]) {
  const source = reviewedDevelopmentSource34(agentId)
  if (!source || context?.memberIds) return null
  const base = { gameVersion: '3.4', status: 'candidate' as const, sourceRefs: [source] }
  const outOfCombat = {
    requirement: 'required',
    boundary: 'minimum',
    observation: 'out_of_combat',
  } as const
  const reference = { ...outOfCombat, observation: 'reference' as const }

  if (agentId === reviewed.agentId) {
    const { maximumCritRatePercent, atkPerCritRatePercent, maximumBonusAtk } =
      reviewed.additionalAbilityCritCapReference.additionalAbility
    const localCrit = severianSignatureMenuCritTarget(context?.engineId, context?.engineRefinement)
    const condition = severianSignatureCritCondition(context?.engineId, context?.engineRefinement)
    return {
      ...base,
      value: {
        critRate: localCrit ?? maximumCritRatePercent,
        targetSemantics: {
          critRate: localCrit == null ? { ...outOfCombat, observation: 'in_combat' } : outOfCombat,
        },
      },
      conditions: [
        `队伍中有其他支援、击破或同阵营代理人时，「最优编配」每1%暴击率提供${atkPerCritRatePercent}攻击力。战斗内${maximumCritRatePercent}%暴击率时可获得${maximumBonusAtk}攻击力。`,
        ...(condition ? [condition] : []),
      ],
    }
  }
  if (agentId === phoenix.agentId) {
    return {
      ...base,
      value: {
        anomalyMastery: phoenix.initialMasteryReference.minimumForScorchCritCap,
        targetSemantics: { anomalyMastery: outOfCombat },
      },
      conditions: [
        '初始异常掌控255时，「灼蚀」下敌人受到的异常伤害暴击率达到上限。战斗中的临时掌控增益不计入。',
        '满核心搭配60级专属音擎、法厄同之歌2件和6号位异常掌控，局外异常掌控约255.36。',
      ],
    }
  }
  if (agentId === 'agent-remielle') {
    const gear = reviewedRemielleBuildReference33
    const { id, sourceVersion, checkedAt, contentHash } = gear.source
    return {
      ...base,
      sourceRefs: [
        ...base.sourceRefs,
        { id, sourceVersion, checkedAt, contentHash, evaluatedForVersion: '3.4' },
      ],
      value: {
        ...gear.observation.observed,
        targetSemantics: { atk: reference, anomalyProficiency: reference },
      },
      conditions: [gear.condition, '攻击力和异常精通来自同一套参考配装。'],
    }
  }
  return null
}

export function getPlayerBuildTargetPanel(
  agentId: string,
  context?: Parameters<typeof readPanel>[1],
) {
  const panel = readPanel(agentId, context)
  if (!panel) return reviewedDevelopmentPanel34(agentId, context)
  if (agentId === reviewed.agentId && panel.sourceRefs.some((source) => source.id === reviewed.id))
    return reviewedPanel(panel, context)
  return panel
}

export function getPlayerBuildAuthorityProfile(...args: Parameters<typeof readAuthority>) {
  const profile = readAuthority(...args)
  if (args[0] !== reviewed.agentId || !profile) return profile
  const fields = profile.guidance.fields.map((field) => {
    if (!field.sourceRefs.some((source) => source.id === reviewed.id)) return field
    if (field.fieldId === 'build.target_panel') return reviewedPanel(field, args[1])
    if (field.fieldId === 'progression.skill_core_cinema') {
      const value = field.value as { formedReference?: { conditions?: readonly string[] } } | null
      const formed = value?.formedReference
      if (formed?.conditions)
        return {
          ...field,
          conditions: correctSeverianConditions(field.conditions),
          value: {
            ...value,
            formedReference: {
              ...formed,
              conditions: correctSeverianConditions(formed.conditions),
            },
          },
        }
    }
    return { ...field, conditions: correctSeverianConditions(field.conditions) }
  })
  const next = { ...profile, guidance: { ...profile.guidance, fields } }
  return { ...next, contentHash: stableContentHash({ ...next, contentHash: undefined }) }
}

export function getPlayerBuildKnowledgeProfile(agentId: string) {
  const version = currentVersionProjection.gameVersion
  const exactTeams = reviewedReleasedTeamDirections(version).filter((team) =>
    team.memberIds.includes(agentId),
  )
  const baseline = version === '3.4' ? currentTeamGuidanceField(agentId) : undefined
  const reviewedBaseline = baseline?.currentApplicability === 'continuous' ? baseline : undefined
  if (!exactTeams.length && !reviewedBaseline && agentId !== reviewed.agentId)
    return readProfile(agentId)

  const profile = getAgentProfile(agentId)
  const path = 'build.team_bangboo_scenario'
  const previous = profile.fields.find((field) => field.path === path)
  const releasedNames = new Map(
    currentScopeManifest.entries
      .filter(
        (entry) =>
          entry.domain === 'agent' && entry.releaseState === 'released' && entry.accountOwnable,
      )
      .map((entry) => [entry.stableId, entry.displayName]),
  )
  const teams = exactTeams.flatMap((team) => {
    const names = team.memberIds.map((id) => releasedNames.get(id))
    if (names.some((name) => !name)) return []
    return [{ ...team, names }]
  })
  const previousLines = [
    ...strings(reviewedBaseline?.value),
    ...(Array.isArray(previous?.value) ? strings(previous.value) : []),
  ]
  const teamKey = (names: readonly (string | undefined)[]) => [...names].sort().join('|')
  const publishedKeys = new Set(teams.map(({ names }) => teamKey(names)))
  const retained = previousLines.filter((line) => {
    const names = line
      .replace(/^历史攻略参考：/, '')
      .split('；', 1)[0]!
      .split('、')
    const key = teamKey(names)
    if (publishedKeys.has(key)) return false
    publishedKeys.add(key)
    return true
  })
  const reviewedLines = teams.map(
    (team) => team.names.join('、') + '；' + team.conditions.join('；'),
  )
  const lines = [...reviewedLines, ...retained]
  const displayLines = agentId === reviewed.agentId ? correctSeverianConditions(lines) : lines
  const sourceRefs = teams.flatMap((team) =>
    team.sourceRefs.map((source) => ({
      ...source,
      licenseBoundary: '社区或官方攻略的配队事实摘要。',
    })),
  )
  const field: AgentProfileField | undefined =
    teams.length || reviewedBaseline
      ? {
          group: 'build_guidance',
          path,
          value:
            previous?.value && typeof previous.value === 'object' && !Array.isArray(previous.value)
              ? { reviewedTeams: displayLines, sourceScenario: previous.value }
              : displayLines,
          status: 'candidate',
          gameVersion: teams.length ? version : (reviewedBaseline?.gameVersion ?? version),
          originalSourceVersion: null,
          lastChangeVersion: version,
          currentApplicability: 'continuous',
          sourceRefs: [
            ...new Map(
              [
                ...sourceRefs,
                ...(reviewedBaseline?.sourceRefs ?? []),
                ...(previous?.sourceRefs ?? []),
              ].map((source) => [source.id, source]),
            ).values(),
          ],
          verifiedAt:
            [
              ...sourceRefs.map((source) => source.checkedAt),
              reviewedBaseline?.verifiedAt,
              previous?.verifiedAt,
            ]
              .filter((date): date is string => typeof date === 'string')
              .sort()
              .at(-1) ?? null,
          conflict: null,
          conditions: [...new Set(teams.flatMap((team) => team.conditions))],
          reason: '当前可用的精确三人配队与替位。',
        }
      : previous
        ? { ...previous, value: displayLines }
        : undefined
  if (!field) return readProfile(agentId)
  const fields = [...profile.fields.filter((item) => item.path !== path), field]
  return projectBuildKnowledgeProfile(agentId, { ...profile, fields })
}
