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
import { reviewedDevelopmentPanel } from './active/reviewedDevelopmentFacts'
import { reviewedRemielleBuildReference33 } from './reviewedRemielleBuildReference33'
import { stableContentHash } from './types'
import reviewed from './data/reviewed-severian-build-guidance.3.3.json'

import {
  correctSeverianConditions,
  severianSignatureCritCondition,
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

export function getPlayerBuildTargetPanel(
  agentId: string,
  context?: Parameters<typeof readPanel>[1],
) {
  const panel = readPanel(agentId, context)
  if (!panel) {
    // This observation is keyed to a named loadout, independently of the team.
    // A team comparison may show it only beside the matching suggested W-Engine.
    const remielleRecipe =
      agentId === 'agent-remielle' &&
      context?.engineId === reviewedRemielleBuildReference33.engineId
    return reviewedDevelopmentPanel(
      agentId,
      remielleRecipe ? { ...context, memberIds: undefined } : context,
    )
  }
  if (agentId !== reviewed.agentId || !panel.sourceRefs.some((s) => s.id === reviewed.id))
    return panel
  return reviewedPanel(panel, context)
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
