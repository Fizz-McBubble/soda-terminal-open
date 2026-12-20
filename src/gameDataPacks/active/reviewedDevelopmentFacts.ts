import type { CurrentBuildTargetPanelContext } from '../currentBuildAuthorityTypes'
import { getCurrentAgentEventContract } from '../../calculation/currentAgentMechanicContracts'
import { stableContentHash } from '../../domain/stableContentHash'
import reviewed from '../data/reviewed-severian-build-guidance.3.3.json'
import phoenix from '../data/reviewed-phoenix-build-guidance.3.3.json'
import { reviewedRemielleBuildReference33 } from '../reviewedRemielleBuildReference33'
import { severianSignatureCritCondition } from '../severianPlayerConditions33'
import type { skillLabels } from '../../pages/agentDevelopmentSkillPriority'
import { currentVersionProjection } from '../currentVersionProjection'
import { activeReleaseSourceIdentities } from './currentReleaseIdentities'

type Skill = keyof typeof skillLabels

// The 3.4 game skill-priority entries cover potential levels 0 through 6.
// Keep the published tiers without turning the order into numeric skill goals.
const skillPriorities = {
  'agent-ju-fufu': [
    ['core', 'chain'],
    ['special', 'assist'],
    ['basic', 'dodge'],
  ],
  'agent-vivian': [['core', 'basic'], ['special', 'chain', 'assist'], ['dodge']],
  'agent-phoenix': [
    ['core', 'basic'],
    ['special', 'chain'],
    ['assist', 'dodge'],
  ],
  'agent-severian': [['core', 'basic', 'chain', 'special'], ['assist'], ['dodge']],
} satisfies Record<string, Skill[][]>

// Minimal reviewed facts available to both distributors. Raw character archives stay private.
const reviewedSources = {
  'agent-ju-fufu': [1391, '0147956b803c4b26241784b6a933315ef0e6f58fa382e6eac9445c0008709a7b'],
  'agent-vivian': [1331, 'cb719ebb6e4dfc896267f89011d52e8afef42911c20654496e69937e3ade8eec'],
  'agent-phoenix': [1641, '196a1a4645c965fb2edd24152a58df017dbdb5f6fdd975094cfcc7315354ac1a'],
  'agent-severian': [1631, '479444e00be90c36835cd3a16e047849ad624680831798193a9d4b6a191dc963'],
  'agent-remielle': [1581, 'cebe990fbe0b36fb25d09f86b2240f8d8db3ea77e2fecbbca897dcb56fe0aa7e'],
} satisfies Record<string, [number, string]>

export function reviewedDevelopmentSource(agentId: string) {
  if (currentVersionProjection.gameVersion !== '3.4') return undefined
  const release = activeReleaseSourceIdentities.find(
    (entry) =>
      entry.stableId === agentId && entry.domain === 'agent' && entry.releaseState === 'released',
  )
  const source = release
    ? ([Number(release.gameId), release.rawSha256] as const)
    : reviewedSources[agentId as keyof typeof reviewedSources]
  if (!source) return undefined
  const [gameId, sha256] = source
  return {
    id: `nanoka-3.4-character-${gameId}:development`,
    gameId,
    url: 'https://static.nanoka.cc/zzz/3.4/zh/character/' + gameId + '.json',
    sourceVersion: '3.4',
    evaluatedForVersion: '3.4',
    checkedAt: '2026-12-03',
    contentHash: sha256,
  }
}

export function reviewedSharpEnergyPanel(agentId: string) {
  if (agentId !== 'agent-sunbringer') return undefined
  const source = reviewedDevelopmentSource(agentId)
  if (!source) return undefined
  return { source, values: { sharpEnergyRegen: 1.5, maxSharpEnergy: 120 } }
}

export function getReviewedDevelopmentSkillGroups(agentId: string): Skill[][] | undefined {
  if (!reviewedDevelopmentSource(agentId)) return undefined
  return skillPriorities[agentId as keyof typeof skillPriorities]
}

function severianSignatureMenuCritTarget(engineId?: string | null, refinement?: number | null) {
  const { engine, additionalAbility } = reviewed.additionalAbilityCritCapReference
  if (engineId !== engine.id || refinement == null) return null
  const bonus = engine.passivePermanentCritRateByRefinement[refinement - 1]
  return bonus === undefined
    ? null
    : Math.round(additionalAbility.maximumCritRatePercent - bonus * 100)
}

const sunbringerBattlePanel = {
  level: 60,
  defense: { min: 2300, max: 2600, upperOpen: true },
  combatCritRate: 200,
}

const sunbringerBattlePanelSource = {
  id: 'prydwen-sunbringer-3.4-endgame-reference',
  url: 'https://www.prydwen.gg/zenless/characters/sunbringer',
  sourceVersion: '3.4',
  evaluatedForVersion: '3.4',
  checkedAt: '2026-12-06',
  contentHash: stableContentHash(sunbringerBattlePanel),
}

const reviewablePanelAgents = [
  'agent-sunbringer',
  'agent-severian',
  'agent-phoenix',
  'agent-remielle',
]

export function hasReviewedDevelopmentPanel(agentId: string) {
  return reviewablePanelAgents.includes(agentId) && Boolean(reviewedDevelopmentSource(agentId))
}

export function remielleTeamAttackTarget(members?: readonly string[]) {
  if (
    members?.length !== 3 ||
    new Set(members).size !== 3 ||
    !members.includes('agent-remielle') ||
    !members.every((id) => getCurrentAgentEventContract(id)?.identity.specialty === 'anomaly')
  )
    return undefined
  return 1600 / 0.4
}

export function reviewedDevelopmentPanel(
  agentId: string,
  context?: CurrentBuildTargetPanelContext,
) {
  const source = reviewedDevelopmentSource(agentId)
  if (!source || !hasReviewedDevelopmentPanel(agentId)) return null
  const base = { gameVersion: '3.4', status: 'candidate' as const, sourceRefs: [source] }
  const outOfCombat = {
    requirement: 'required',
    boundary: 'minimum',
    observation: 'out_of_combat',
  } as const
  const reference = {
    ...outOfCombat,
    observation: 'reference' as const,
    requirement: 'optional' as const,
  }
  const inCombat = { ...outOfCombat, observation: 'in_combat' as const }
  const members = context?.memberIds
  const declaredTrio =
    members && members.length === 3 && new Set(members).size === 3 && members.includes(agentId)

  if (agentId === 'agent-sunbringer') {
    return {
      ...base,
      sourceRefs: [...base.sourceRefs, sunbringerBattlePanelSource],
      value: {
        def: sunbringerBattlePanel.defense,
        critRate: sunbringerBattlePanel.combatCritRate,
        targetSemantics: { def: reference, critRate: inCombat },
      },
      conditions: [
        '200%是战斗中的锐暴满档参考。先核对极昼和实际生效的音擎、盘套及队友增益，不将其作为初始面板线。',
        '防御力2300–2600+是作者的60级培养参考。用丽娜穿透方案时，仍按该套装自身的防御触发条件核对。',
      ],
    }
  }

  if (agentId === reviewed.agentId) {
    const { maximumCritRatePercent, atkPerCritRatePercent, maximumBonusAtk } =
      reviewed.additionalAbilityCritCapReference.additionalAbility
    const character = getCurrentAgentEventContract(agentId)?.identity
    if (
      members &&
      (!declaredTrio ||
        !character ||
        !members.some((id) => {
          if (id === agentId) return false
          const other = getCurrentAgentEventContract(id)?.identity
          return Boolean(
            other &&
            (other.specialty === 'support' ||
              other.specialty === 'stun' ||
              (character.faction && other.faction === character.faction)),
          )
        }))
    )
      return null
    const localCrit = severianSignatureMenuCritTarget(context?.engineId, context?.engineRefinement)
    const condition = severianSignatureCritCondition(context?.engineId, context?.engineRefinement)
    return {
      ...base,
      value: {
        critRate: localCrit ?? maximumCritRatePercent,
        targetSemantics: {
          critRate: localCrit == null ? inCombat : outOfCombat,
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
    const { id, url, sourceVersion, checkedAt, contentHash } = gear.source
    const attackTarget = remielleTeamAttackTarget(members)
    if (attackTarget) {
      return {
        ...base,
        value: {
          atk: attackTarget,
          targetSemantics: { atk: outOfCombat },
          contextualMechanicTargets: { atk: attackTarget },
        },
        conditions: [
          '三名异常代理人时，初始攻击力的40%转成全队攻击力，最多1600点。蕾米埃尔初始攻击力4000时达到上限。',
          '异常精通仍影响异化及耀变；这里的攻击目标只覆盖追加能力的攻击转化。',
        ],
      }
    }
    // The guide measured a specific configuration and no universal attack/AP gate.
    if (members || (context?.engineId != null && context.engineId !== gear.engineId)) return null
    return {
      ...base,
      sourceRefs: [
        ...base.sourceRefs,
        { id, url, sourceVersion, checkedAt, contentHash, evaluatedForVersion: '3.4' },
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
