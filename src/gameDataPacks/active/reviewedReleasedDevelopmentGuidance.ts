import { getAgentAscensionMaterialFacts } from '../../calculation/agentAscensionMaterials32'
import { getCurrentAgentEventContract } from '../../calculation/currentAgentMechanicContracts'
import { stableContentHash } from '../../domain/stableContentHash'
import type { AgentProfileField, AgentProfileSourceRef } from '../agentProfileFieldProjection'
import { currentBuildFieldIds, type CurrentBuildFieldId } from '../currentBuildAuthorityTypes'
import { getGameData33BuildGuidanceFields } from '../gameData33BuildGuidance'
import { getCurrentPanelGrowthAgent } from '../panel/currentPanelData'
import { reviewedSeverianSourceDirections33 } from '../reviewedSeverianTeam33'
import { getReviewedPhoenixTeam33 } from '../reviewedCurrentGuidance33'
import { getActiveReleasedSkillPriority } from './releasedBuildGuidance'
import { reviewedDevelopmentPanel, reviewedDevelopmentSource } from './reviewedDevelopmentFacts'

const checkedAt = '2026-12-06'

// Each entry was reviewed against the corresponding released 3.4 character
// and the exact 3.3 field payload, including the older source and its conditions.
const continuity = {
  'agent-severian': {
    'progression.lv60_and_ascension': 'fnv1a-5cdd3cd7',
    'progression.skill_core_cinema': 'fnv1a-ae40cc3d',
    'build.wengines': 'fnv1a-97105918',
    'build.drive_disc_sets': 'fnv1a-198d65eb',
    'build.main_sub_stats': 'fnv1a-433a546b',
    'build.progression': 'fnv1a-1165ae08',
    'build.team_bangboo_scenario': 'fnv1a-5db7b0d5',
  },
  'agent-phoenix': {
    'progression.lv60_and_ascension': 'fnv1a-83e2e1fc',
    'progression.skill_core_cinema': 'fnv1a-44a7f3c5',
    'build.wengines': 'fnv1a-1596985a',
    'build.drive_disc_sets': 'fnv1a-bab3d752',
    'build.main_sub_stats': 'fnv1a-60acfe4c',
    'build.progression': 'fnv1a-6e32e76f',
    'build.team_bangboo_scenario': 'fnv1a-326f58c8',
  },
} satisfies Record<string, Partial<Record<CurrentBuildFieldId, string>>>

const releasedSkillReview = {
  'agent-sunbringer': {
    notableLevels: [
      { level: 1, direction: '入场获得120点愿火，改变开场聚锋条件。' },
      { level: 2, direction: '追加烬痕累积，并在聚锋后额外回复200点喧响值。' },
    ],
    notes: [
      '核心技与特殊技、连携终结技及普攻（执旌·聚锋与毁伤结算）同步优先，支援技（反制支援）次之，闪避按需补足。',
      '一影与二影改变开场和烬痕轴。各项投入依当前队伍手法决定。',
    ],
  },
  'agent-kafka': {
    notableLevels: [
      {
        level: 1,
        direction: '全队紊乱伤害提高25%，掣电无视15%全属性伤害抗性，终结技回复10点能量。',
      },
      { level: 2, direction: '狩猎序曲期间异常精通提高35点，自身伤害提高25%，退出后延续20秒。' },
    ],
    notes: [
      '先升级核心技和特殊技，再补普通攻击与连携技。让队友先施加属性异常，再让卡芙卡触发掣电。',
      '队里有支援或另一位异常代理人时，初始能量自动回复超过1.2的部分，每满0.12可转化为10点异常掌控，最多140点。',
    ],
  },
  'agent-robin': {
    notableLevels: [
      { level: 1, direction: '消耗重音后获得80秒全队20%无视防御，并可提供特殊护盾。' },
      { level: 2, direction: '发动追加攻击后，全队获得20秒15%全属性抗性无视。' },
    ],
    notes: [
      '核心技和特殊技优先升满，分别提升全队增伤与防御。需要补失衡时再练连携技和支援技，后台协奏时普攻和闪避可不练。',
      '一影的防御无视和二影的抗性无视各有触发条件。',
    ],
  },
}

function sourceRef(agentId: string): AgentProfileSourceRef | undefined {
  const source = reviewedDevelopmentSource(agentId)
  if (!source) return undefined
  return {
    id: source.id,
    url: source.url,
    sourceVersion: '3.4',
    checkedAt: source.checkedAt,
    contentHash: source.contentHash,
    licenseBoundary: '仅采用国服正式角色的已审养成字段和条件。',
  }
}

function legacyDevelopmentField(
  agentId: string,
  fieldId: CurrentBuildFieldId,
  source: AgentProfileSourceRef,
) {
  const checks = continuity[agentId as keyof typeof continuity] as
    | Partial<Record<CurrentBuildFieldId, string>>
    | undefined
  const expected = checks?.[fieldId]
  if (!expected) return undefined
  const field = getGameData33BuildGuidanceFields(agentId).find(
    (candidate) => candidate.path === fieldId,
  )
  if (!field || stableContentHash(field) !== expected) return undefined
  const adopted: AgentProfileField = {
    ...field,
    gameVersion: '3.4',
    reviewedSourceTier: 'continuity_reviewed',
    sourceRefs: [...field.sourceRefs, source],
    verifiedAt: checkedAt,
  }
  if (fieldId !== 'build.team_bangboo_scenario') return adopted

  if (agentId === 'agent-severian') {
    const [team] = reviewedSeverianSourceDirections33('3.4')
    if (!team) return undefined
    adopted.value = [
      '赛维里安／诺姆／耀嘉音。诺姆提供失衡和连携机会，赛维里安用苍风影猎输出，耀嘉音按快速支援交接增益。',
      ...(Array.isArray(field.value) ? field.value : []),
    ]
    adopted.sourceRefs.push(
      ...team.sourceRefs.map((ref) => ({
        ...ref,
        licenseBoundary: '原攻略同队成员和职责的最小事实。邦布按实际队伍条件选择。',
      })),
    )
  } else {
    const team = getReviewedPhoenixTeam33(agentId)
    if (!team) return undefined
    adopted.value = [
      team.members + '。' + team.condition,
      ...(Array.isArray(field.value) ? field.value : []),
    ]
    adopted.sourceRefs.push(...team.sources)
  }
  return adopted
}

export function reviewedActiveDevelopmentField34(
  agentId: string,
  fieldId: CurrentBuildFieldId,
): AgentProfileField | undefined {
  const relevant =
    agentId in releasedSkillReview || agentId in continuity || agentId === 'agent-remielle'
  if (!relevant) return undefined
  const source = sourceRef(agentId)
  if (!source) return undefined
  const common = {
    group: 'build_guidance' as const,
    path: fieldId,
    status: 'verified_candidate' as const,
    gameVersion: '3.4',
    originalSourceVersion: '3.4',
    lastChangeVersion: '3.4',
    currentApplicability: 'continuous' as const,
    sourceRefs: [source],
    verifiedAt: agentId === 'agent-kafka' ? '2027-01-01' : checkedAt,
    conflict: null,
  }
  if (fieldId === 'build.target_panel') {
    const panel = reviewedDevelopmentPanel(agentId)
    if (!panel) return undefined
    return {
      ...common,
      status: panel.status,
      value: panel.value,
      sourceRefs: panel.sourceRefs.map((ref) =>
        ref.id === source.id
          ? source
          : {
              ...ref,
              licenseBoundary:
                'licenseBoundary' in ref
                  ? ref.licenseBoundary
                  : '仅采用作者明确的数值、配装和适用条件。',
            },
      ),
      conditions: panel.conditions,
      reason: '按当前机制和对应配装提供可核查的养成目标或参考。',
    }
  }
  const retained = legacyDevelopmentField(agentId, fieldId, source)
  if (retained) return retained

  const released = releasedSkillReview[agentId as keyof typeof releasedSkillReview]
  if (!released) return undefined
  if (fieldId === 'progression.lv60_and_ascension') {
    const panel = getCurrentPanelGrowthAgent(agentId)
    const mechanic = getCurrentAgentEventContract(agentId)
    const materials = getAgentAscensionMaterialFacts(agentId)
    if (
      !panel ||
      mechanic?.externalId !== materials?.gameId ||
      materials?.status !== 'supported' ||
      materials.source.sourceVersion !== '3.4' ||
      materials.source.sha256.toLowerCase() !== source.contentHash
    )
      return undefined
    return {
      ...common,
      value: {
        kind: 'current_level60_and_ascension_facts',
        level: panel.level,
        ascension: panel.ascension,
        stats: panel.stats,
        core: panel.core,
        ascensionMaterials: materials,
        factRepresentation: 'current_panel_growth_projection',
        completion: 'static_panel_and_ascension_material_facts_known',
      },
      conditions: ['正式60级、满突破的成长与材料，实际进度以账号记录为准。'],
      reason: '正式原件、静态成长与五次突破材料按同一角色身份核对。',
    }
  }
  if (fieldId !== 'progression.skill_core_cinema') return undefined
  const groups = getActiveReleasedSkillPriority(agentId, '3.4')
  if (!groups) return undefined
  return {
    ...common,
    value: {
      kind: 'current_skill_core_cinema',
      skillPriority: { groups, globalOrderClaimed: false },
      sourceDirections: released.notes,
      skillTargets: { core: { value: 7, display: 'F', targetType: 'exact_integer' } },
      cinema: {
        recommendedLevels: [],
        notableLevels: released.notableLevels,
        pullOrder: null,
        status: 'key_levels_only',
      },
    },
    conditions: released.notes,
    reason: '采用国服技能优先组并列出影响手法的影画触发。',
  }
}

export function reviewedActiveDevelopmentVersionImpact34(
  agentId: string,
  select: (fieldId: CurrentBuildFieldId) => AgentProfileField | undefined,
): AgentProfileField | undefined {
  const newlyReleased = agentId in releasedSkillReview
  if (!newlyReleased && !(agentId in continuity) && agentId !== 'agent-remielle') return undefined
  const source = sourceRef(agentId)
  if (!source) return undefined
  const adopted = currentBuildFieldIds
    .filter((fieldId) => fieldId !== 'build.version_change_impact')
    .flatMap((fieldId) => {
      const field = select(fieldId)
      if (field?.gameVersion !== '3.4' || field.status === 'missing' || field.conflict) return []
      return [
        {
          fieldPath: fieldId,
          sourceStatus: field.status,
          contentHash: stableContentHash(field.value),
        },
      ]
    })
  if (!adopted.length) return undefined
  return {
    group: 'build_guidance',
    path: 'build.version_change_impact',
    value: {
      baseVersion: newlyReleased ? null : '3.3',
      targetVersion: '3.4',
      disposition: newlyReleased
        ? 'new_agent_current_fields_reviewed'
        : 'rederived_current_reference_continuity',
      adoptedBuildFields: adopted,
      ...(agentId === 'agent-remielle'
        ? { note: '4000初始攻击仅对应三异常队的攻击转化满档，原专武方案的面板观测单独保留。' }
        : {}),
    },
    status: 'verified_candidate',
    gameVersion: '3.4',
    originalSourceVersion: '3.4',
    lastChangeVersion: '3.4',
    currentApplicability: 'continuous',
    sourceRefs: [source],
    verifiedAt: agentId === 'agent-kafka' ? '2027-01-01' : checkedAt,
    conflict: null,
    conditions: [
      newlyReleased ? '按本次实装原件和已采用养成资料。' : '逐项复核保留原来源、配装和触发条件。',
    ],
    reason: '记录本版核对的养成字段及对应适用范围。',
  }
}
