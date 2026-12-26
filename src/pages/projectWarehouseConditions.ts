import type { ReviewedTeamDiscDirection } from '../gameDataPacks/reviewedTeamDiscConditionTypes'

// Only these branches have been checked for this player-facing projection.
const reviewedBranches = new Set([
  'miyoushe-77017654-miyabi-remielle-anomaly',
  'miyoushe-77017654-miyabi-remielle-anomaly-m2plus',
  'miyoushe-77017654-miyabi-remielle-yanagi-experimental',
  'miyoushe-77017654-yanagi-remielle-velina-disorder',
])

// Some source passages describe multiple builds. Only show the part for this branch.
const branchConditions: Record<string, readonly [string, string]> = {
  'agent-nekomata:reviewed-miyoushe-76994144-nekomata-sunna-white-water-ballad': [
    '与千夏搭配时，沧浪行歌可利用帷幕的暴击收益。',
    'With Sunna, use White Water Ballad for CRIT during Ether Veil.',
  ],
  'agent-nekomata:reviewed-miyoushe-76994144-nekomata-astra-woodpecker-electro': [
    '与耀嘉音搭配时，用啄木鸟电音补暴击和攻击力。',
    'With Astra Yao, Woodpecker Electro provides CRIT and ATK.',
  ],
  'agent-lycaon:reviewed-miyoushe-73045858-lycaon-potential-illustrated-teams': [
    '莱卡恩激发潜能 6/6，与苍角、雅或雨果、莱特组队时，比较 6 号位冲击力和能量自动回复。',
    'Check Potential 6/6 and a team with Soukaku and Miyabi or Hugo and Lighter. Compare Impact and Energy Regen in slot 6.',
  ],
  'agent-piper:reviewed-miyoushe-77017654-piper-remielle-velina-image': [
    '这支队伍里，派派可替代简。4 号位精通、5 号位穿透率或物理伤害、6 号位掌控。',
    'Piper can replace Jane alongside Remielle Dan and Velina. Use Proficiency in slot 4, PEN Ratio or Physical DMG in slot 5 and Mastery in slot 6.',
  ],
  'agent-nangong:reviewed-miyoushe-74153268-nangong-aria-phaethons-melody': [
    '爱芮队可用法厄同之歌四件，二件套补异常精通。',
    'With Aria, use four pieces of Phaethon’s Melody and two pieces that boost Anomaly Proficiency.',
  ],
  'agent-nangong:reviewed-miyoushe-74153268-nangong-anomaly-support-astral-voice': [
    '其他异常队搭配支援位时，可用快速支援触发静听嘉音，二件套补异常掌控。',
    'In other Anomaly teams with a Support, trigger Astral Voice through Quick Assists and use two pieces for Mastery.',
  ],
  'agent-cissia:reviewed-miyoushe-74657525-cissia-seed-astral-voice': [
    '辅助席德时，靠快速支援叠加静听嘉音的增伤，二件套补回能。',
    'When supporting Seed, trigger Quick Assists to stack Astral Voice. Use the two-piece bonus for Energy Regen.',
  ],
}

// Materialize the source match and the exact fields used by the warehouse drawer.
// Team eligibility, combat evidence and account choices stay with the resolver.
export function projectWarehouseConditions(rows: readonly ReviewedTeamDiscDirection[]) {
  const profiles = rows.map((row) => ({
    row,
    profileId: row.agentId + ':reviewed-' + row.id,
    detail: row.source.locator.text,
  }))
  const localized = profiles
    .filter(({ profileId }) => Object.hasOwn(branchConditions, profileId))
    .map(({ profileId, detail }) => ({ profileId, detail, labels: branchConditions[profileId]! }))
  const directions = profiles
    .filter(({ row }) => reviewedBranches.has(row.id) && row.exactMemberSets.length === 1)
    .map(({ profileId, detail, row }) => ({
      profileId,
      detail,
      agentId: row.agentId,
      members: row.exactMemberSets[0]!,
      range: row.mindscapeRangeByAgentId?.[row.agentId] ?? null,
      requiresExplicitSelection: !!row.requiresExplicitSelection,
      retainBasePlans: !!row.retainBasePlans,
      primary: row.setPlan.primarySetIds,
      secondary: row.setPlan.secondarySetIds,
      mainStats: row.mainStats ?? {},
      subStatCandidates: row.subStatCandidates ?? [],
    }))
  return { localized, directions }
}
