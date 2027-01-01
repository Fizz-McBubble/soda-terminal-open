import kafka from '../gameDataPacks/data/reviewed-kafka-numeric.3.4.json'
import { currentAgentDirectory } from '../assault/catalog'
import { getAgentCapability } from '../assault/agentCapabilities'
import { getHoyoBuildCurrentSkillDirection32 } from '../gameDataPacks/reviewedHoyoBuildCurrentSkillGuidance32'
import { stableContentHash } from '../gameDataPacks/types'
import type { FormedTeamReference } from '../application/publicFormedTeamReference'
import { currentVersionProjection } from '../gameDataPacks/currentVersionProjection'
import {
  getPhoenixFormedReference33,
  getSeverianFormedReference33,
} from '../gameDataPacks/gameData33BuildGuidance'

/** Local formed-team policy. Guide investment tags select a reference state;
 * they never supply a damage multiplier, a team tier, or an account observation. */
export const formedTeamCultivationPolicy = Object.freeze({
  id: 'formed-team-reviewed-key-mindscapes/v1',
  gameVersion: '3.2',
  aRankMindscape: 6,
  sRankSelection: 'highest-reviewed-big-upgrade-within-m1-m2',
  level: 60,
  baseSkillLevel: 11,
  coreLevel: 7,
  supportedPotential: 6,
})

export function supportsFormedCombatPotential(agentId: string) {
  const capability = getAgentCapability(agentId)
  if (!capability?.supportsPotentialImage) return false
  if (capability.sourceVersion !== '3.4') return true
  return (
    agentId === 'agent-ju-fufu' &&
    capability.sourceContentHash ===
      '0147956b803c4b26241784b6a933315ef0e6f58fa382e6eac9445c0008709a7b'
  )
}

export function formedAgentCultivation(agentId: string, memberIds: readonly string[] = []) {
  const agent = currentAgentDirectory.find((row) => row.id === agentId)
  if (!agent || !['S', 'A'].includes(agent.rarity ?? ''))
    throw new Error(`成型参考缺少S/A身份：${agentId}`)
  if (
    (agentId === 'agent-phoenix' || agentId === 'agent-severian') &&
    (currentVersionProjection.gameVersion === '3.3' ||
      currentVersionProjection.gameVersion === '3.4')
  ) {
    const reference =
      agentId === 'agent-severian' ? getSeverianFormedReference33() : getPhoenixFormedReference33()
    if (!reference || agent.rarity !== 'S')
      throw new Error(`成型参考缺少已复核关键影画：${agentId}`)
    return {
      agentId,
      level: reference.level,
      mindscape: reference.mindscape,
      potential: reference.potential,
      baseSkillLevel: reference.baseSkillLevel,
      coreLevel: reference.coreLevel,
      reason:
        agentId === 'agent-severian'
          ? '已复核1影成型参考；普攻/冲刺/闪反/支援无视风抗与招式流息获取按条件生效。'
          : '已复核1影成型参考；灼蚀目标异常暴伤与燃烧攻击燔焰效率按条件生效。',
      evidenceRefs: [reference.source.url],
      sourceHash: reference.source.contentHash,
      conditions: [...reference.conditions],
    }
  }
  if (agentId === kafka.stableId && currentVersionProjection.gameVersion === kafka.gameVersion) {
    return {
      agentId,
      level: 60,
      mindscape: 2,
      potential: null,
      baseSkillLevel: 11,
      coreLevel: 7,
      reason: '按已复核关键影画采用2影成型参考',
      evidenceRefs: [
        kafka.source.url,
        'https://www.icy-veins.com/zenless-zone-zero/kafka-guide-best-builds',
      ],
      sourceHash: kafka.source.rawSha256,
    }
  }
  if (
    (agentId === 'agent-sunbringer' || agentId === 'agent-robin') &&
    currentVersionProjection.gameVersion === '3.4'
  ) {
    const isSunbringer = agentId === 'agent-sunbringer'
    return {
      agentId,
      level: 60,
      mindscape: 0,
      potential: null,
      baseSkillLevel: 11,
      coreLevel: 7,
      reason: '3.4 上半新上线S级代理人，暂按0影基线参考；关键影画节点与BOX实算待后续复核。',
      evidenceRefs: [
        isSunbringer
          ? 'https://static.nanoka.cc/zzz/3.4/zh/character/1601.json'
          : 'https://static.nanoka.cc/zzz/3.4/zh/character/1661.json',
      ],
      sourceHash: isSunbringer
        ? '59cb879dab01a3d143d08f8106186d845000c158cf34aa7e242ac9a4b978f0d1'
        : '55c8abc0f77b2d65ea02d250db4d3b274379179cdec629f8bd675db6e9f44065',
    }
  }
  const guide = getHoyoBuildCurrentSkillDirection32(agentId)
  const levels =
    guide?.entry.cinemaLevels
      .filter((row) => row.tag === 'Big upgrade' && row.level >= 1 && row.level <= 2)
      .map((row) => row.level) ?? []
  // The reviewed physical pair changes Alice's role and the value of her M2.
  // Keep the exact partner requirement; do not promote every Alice team.
  const physicalPair = agentId === 'agent-alice' && memberIds.includes('agent-jane')
  const mindscape =
    agent.rarity === 'A' ? 6 : physicalPair ? 2 : levels.length ? Math.max(...levels) : null
  if (mindscape === null) throw new Error(`成型参考缺少已复核关键影画：${agentId}`)
  const evidenceRefs = guide ? [guide.source.url] : []
  if (physicalPair) evidenceRefs.push('https://www.prydwen.gg/zenless/characters/jane-doe/')
  const hasModeledCombatPotential = supportsFormedCombatPotential(agentId)
  const potentialSource =
    agentId === 'agent-ju-fufu' && hasModeledCombatPotential
      ? getAgentCapability(agentId)?.sourceUrl
      : null
  if (potentialSource) evidenceRefs.push(potentialSource)
  return {
    agentId,
    level: 60,
    mindscape,
    potential: hasModeledCombatPotential ? 6 : null,
    baseSkillLevel: 11,
    coreLevel: 7,
    reason:
      agent.rarity === 'A'
        ? 'A级满影成型参考'
        : physicalPair
          ? '与简组队采用二影协同参考'
          : `按已复核关键影画采用${mindscape}影成型参考`,
    evidenceRefs,
    sourceHash: guide?.source.contentHash ?? null,
  }
}

export function formedTeamCultivation(memberIds: readonly string[]): FormedTeamReference {
  if (memberIds.length !== 3 || new Set(memberIds).size !== 3)
    throw new Error('成型参考需要三个不同成员。')
  const members = [...memberIds].sort().map((id) => formedAgentCultivation(id, memberIds))
  const current33 =
    (memberIds.includes('agent-phoenix') || memberIds.includes('agent-severian')) &&
    (currentVersionProjection.gameVersion === '3.3' ||
      currentVersionProjection.gameVersion === '3.4')
  const currentKafka =
    memberIds.includes(kafka.stableId) && currentVersionProjection.gameVersion === kafka.gameVersion
  const gameVersion = currentKafka
    ? kafka.gameVersion
    : current33
      ? '3.3'
      : formedTeamCultivationPolicy.gameVersion
  return {
    policy: formedTeamCultivationPolicy.id,
    gameVersion,
    identity: stableContentHash({
      policy: formedTeamCultivationPolicy,
      members,
      ...(currentKafka || current33 ? { gameVersion } : {}),
    }),
    members: members.map((row) => ({
      agentId: row.agentId,
      mindscape: row.mindscape,
      potential: row.potential,
      reason: row.reason,
      level: 60,
      baseSkillLevel: 11,
      coreLevel: 7,
    })),
  }
}
