import { supportsPotentialImage } from '../assault/agentCapabilities'
import { currentAssetProjection } from './currentAssetProjection'
import type { PlayerBuildSource } from './playerBuildSources'
import {
  reviewedEvelynDialynDiscDirection,
  reviewedCissiaSeedDiscDirection,
  getReviewedAdditionalDiscSources,
} from './reviewedAdditionalDiscDirections'
import { explicitGuideTeamDiscPrefix, findRatedTeamDiscDirection } from './reviewedTeamDiscChoice'
import { reviewedImageDiscDirections } from './reviewedImageDiscDirections'
import { reviewedActiveTeamDiscDirections } from './active/releasedBuildGuidance'

import type {
  ReviewedTeamDiscConditionContext,
  ReviewedTeamDiscDirection,
  AppliedReviewedTeamDiscDirection,
} from './reviewedTeamDiscConditionTypes'
export { sunbringerRinaPenetrationDirectionId } from './active/releasedBuildGuidance'
export type {
  ReviewedTeamAgentState,
  ReviewedTeamDiscConditionContext,
  ReviewedTeamDiscDirection,
  AppliedReviewedTeamDiscDirection,
} from './reviewedTeamDiscConditionTypes'

const miyabiDanSource: ReviewedTeamDiscDirection['source'] = {
  postId: '77017654',
  url: 'https://www.miyoushe.com/zzz/article/77017654',
  contentHash: '61077E8797FA13E43CF1BB22398D6F945B468A6057A92BD5B541A7004F302003',
  bodyHash: '93079E5DABA56EC66D9227F96A3284805B826AFBDF4606482F41ACAF07097CB0',
  sourceVersion: '3.1',
  authorVersion: '3.1',
  targetVersion: '3.2',
  localReviewVersion: '3.2',
  localReviewedAt: '2026-10-19T09:42:04.885727Z',
  localReviewScope:
    '精确三人当前可行与单次已存普通虚光的精通方向；不证明当前最优、完整循环或毕业阈值。',
  locator: {
    kind: 'structured_text_span',
    text: '77017654:text:0167-0170；text:0168 UTF16[5983:6026) spanSha256=BD78B6AF5074E44FDABBAB50FA6B5272E4CE07397F85F25E37E9007EC15E4CCB；0167丹柏雅保留直伤；0168丹维雅精通4掌控6、副词双暴；0169二影/六影保留原套装；0170仅称高配柳。',
  },
  secondaryEvidence: [
    {
      url: 'https://zzz.gachabase.net/guides/1/covenant-of-dayat-remielle-dan-guide',
      contentHash: '798ff54dfb97eb10d76369cc8e671b9ac398dc1ee8838b7511e63299d8af2760',
      sourceVersion: '3.1',
      locator:
        'Leifa 2026-07-27；Teambuilding > Ice Vortex；AP/CR雅替代方向；Luminize存储AP不存双暴；Attribute Flux不改变丹身份。',
    },
  ],
}

const miyabiDanAnomalyDirection = {
  agentId: 'agent-miyabi',
  potentialMinimumByAgentId: {},
  mainStats: { '4': ['anomaly_proficiency'], '6': ['anomaly_mastery'] },
  // The author names CR/CD directions, not numerical equality or an AP roll budget.
  subStatCandidates: ['crit_rate', 'crit_dmg'],
  subStatWeights: {},
  targetPanelPolicy: 'omit_base_reference',
  objective: 'declared_luminize_static_volley32',
  setPlan: {
    pattern: '4+2',
    primarySetIds: ['set-freedom-blues'],
    secondarySetIds: ['set-phaethons-melody'],
    sourceText: '丹维雅可选自由4法厄同2；4精通6掌控，副词双暴。该候选不排除其他合法精通副词盘。',
  },
  source: miyabiDanSource,
} satisfies Omit<ReviewedTeamDiscDirection, 'id' | 'exactMemberSets' | 'boundary'>

const source = {
  postId: '76994144',
  url: 'https://www.miyoushe.com/zzz/article/76994144',
  contentHash: 'BBCA160AD2B8E09440743C891D6FFDFF2A349AF015CC0CBA27253F15796AD923',
  bodyHash: 'F66CBC1CEE8AD1939433D7655899C56E7388E795F220478D0A1099788161B9C9',
  sourceVersion: '3.1' as const,
  targetVersion: '3.1' as const,
  locator: {
    kind: 'structured_text_span' as const,
    text: '●驱动盘可根据配队所选的支援位调整，若搭配千夏则选择[沧浪行歌]提供[帷幕]带来的暴击收益，搭配嘉音则选择泛用的[啄木鸟电音]提供稳定的暴击、攻击收益，2件套可根据需求选择河豚、折枝、啄木鸟；',
  },
}

const nekomataPotentialOne = { 'agent-nekomata': 1 } as const
const nekomataDirectionsBoundary =
  '保留原文在精确三人组与猫又潜能至少1级下给出的4+2分支；同篇潜能图补充5号位穿透、攻击与物伤，不改变其他槽位、副词条或评级。'
const nekomataImageSource: PlayerBuildSource = {
  id: 'miyoushe-76994144-potential-mainstat-image',
  url: source.url,
  sourceVersion: '3.1',
  checkedAt: '2026-09-15T00:00:00.000Z',
  contentHash: '1e42bdef351cdcbe704e211cb8aa217a332fe1d89f4ebb12f5de419ea89da6f8',
  verified: true,
  licenseBoundary:
    '同篇归档原图002-1e42bdef351cdcbe.png，潜能ON；5号位穿透率/攻击力/物理属性伤害。仅用于已有潜能条件分支，不推断穿透收益排名。',
}

const nangongSource: ReviewedTeamDiscDirection['source'] = {
  postId: '74153268',
  url: 'https://www.miyoushe.com/zzz/article/74153268',
  contentHash: 'A3F7837D281AF76D505AAB746429078E0F82ECBD9D6407DFD55C410A9DEDA961',
  bodyHash: '54b0e68e6c476c42ef5922f56f14d1aad8084a8a826c47019c0e91f216e127ba',
  sourceVersion: '2.7',
  targetVersion: '3.1',
  locator: {
    kind: 'structured_text_span',
    // Original body UTF-16 offsets 3294:3641; structured_content hash above.
    text: '◆驱动盘装配推荐\n●4件套选择【法厄同之歌】\n»2件套提供了异常掌控加成，4件套提供了异常精通和增伤加成\n（适合爱芮队伍使用）\n»这种情况下2件套可以选择选择：\n［自由蓝调］/［混沌爵士］提供异常精通加成\n\n●4件套也可以选择【静听嘉音】\n»4件套可以通过快速支援叠加增伤效果\n（适合其余异常队伍，需要搭配支援位使用，例如：雅南柚）\n»这种情况下2件套选择就一种：\n［法厄同之歌］提供了8%的异常掌控加成\n\n\n●驱动盘词条选择也非常简单了\n首先4号盘必定选择异常精通盘\n5号盘可选以太盘\n6号盘必定选择异常掌控盘\n副词条以异常精通和攻击百分比词条为主\n\n◆配队推荐\n●妄想天使体系\n①爱芮+南宫羽+千夏\n\n●其余异常体系\n①星见雅+南宫羽+浮波柚叶/妮可\n②爱丽丝/月城柳+南宫羽+浮波柚叶\n\n',
  },
}
const nangongBoundary =
  '复用2.7原帖明确的队伍类型配盘方向，仅作为带队伍条件的当前候选，不宣称当前最优；未匹配其他队伍不表示其不能使用，也不代表技能硬限制。静听嘉音分支需通过快速支援叠加效果，精确成员匹配不等于已完成实际操作或叠满。'

const claretNormaRinaSource: ReviewedTeamDiscDirection['source'] = {
  postId: 'prydwen-claret-32',
  url: 'https://www.prydwen.gg/zenless/characters/claret',
  contentHash: '028F278DA96D0EB8073767A8790FAF55F8D64F018B91296E3CC098876ECF069A',
  bodyHash: '028F278DA96D0EB8073767A8790FAF55F8D64F018B91296E3CC098876ECF069A',
  sourceVersion: '3.2',
  authorVersion: '3.2',
  targetVersion: '3.2',
  locator: {
    kind: 'structured_text_span',
    text: 'Full Team calculations；克拉蕾+诺姆+丽娜；荆棘玫瑰4件+河豚电音2件，4暴击、5穿透、6防御。',
  },
}

const claretKoledaRinaSource: ReviewedTeamDiscDirection['source'] = {
  postId: 'prydwen-claret-32-koleda',
  url: 'https://www.prydwen.gg/zenless/characters/claret',
  contentHash: 'F40C8569D4AC9586A7AD4826ED3D64715C09FFDECA32043258C28CF4C742975C',
  bodyHash: 'F40C8569D4AC9586A7AD4826ED3D64715C09FFDECA32043258C28CF4C742975C',
  sourceVersion: '3.2',
  authorVersion: '3.2',
  targetVersion: '3.2',
  locator: {
    kind: 'structured_text_span',
    text: 'Best teammates；珂蕾妲为击破替代；荆棘玫瑰4件+啄木鸟/河豚2件。',
  },
}

/**
 * Reviewed, source-local condition declarations.  New directions are data
 * entries here; matching below has no agent-specific branch.
 */
export const reviewedTeamDiscDirections: readonly ReviewedTeamDiscDirection[] = [
  ...reviewedActiveTeamDiscDirections(currentAssetProjection.gameVersion),
  {
    ...miyabiDanAnomalyDirection,
    // Keep the historical identity readable; execution now requires observed M0/M1.
    id: 'miyoushe-77017654-miyabi-remielle-anomaly',
    exactMemberSets: [['agent-miyabi', 'agent-remielle', 'agent-velina']],
    mindscapeRangeByAgentId: { 'agent-miyabi': { minimum: 0, maximum: 1 } },
    boundary:
      '丹维雅零/一影精通驾驶员可选方向；丹柏雅保留直伤。5号沿用独立合法候选，副词双暴不表示数值等权；精通副词合法域保留，整体收益由共同目标比较。无精通/掌控毕业门，不证明完整循环或当前最优。',
  },
  {
    ...miyabiDanAnomalyDirection,
    id: 'miyoushe-77017654-miyabi-remielle-anomaly-m2plus',
    exactMemberSets: [['agent-miyabi', 'agent-remielle', 'agent-velina']],
    mindscapeRangeByAgentId: { 'agent-miyabi': { minimum: 2, maximum: 6 } },
    retainBasePlans: true,
    boundary:
      '原文0169明确二影/六影可保留原套装、只换4精通6掌控；三至五影沿二影机制继承为本地推断。自由方案与原来源套装均保留，不预定胜者。二影战斗暴击及六影动作须由实际目标消费；不沿用传统毕业面板。',
  },
  {
    ...miyabiDanAnomalyDirection,
    id: 'miyoushe-77017654-miyabi-remielle-yanagi-experimental',
    exactMemberSets: [['agent-miyabi', 'agent-remielle', 'agent-yanagi']],
    mindscapeRangeByAgentId: { 'agent-miyabi': { minimum: 0, maximum: 6 } },
    requiresExplicitSelection: true,
    retainBasePlans: true,
    boundary:
      '原文0170仅称高配柳可尝试，未定义影画/音擎/面板资格。仅显式选择此实验玩法时开放借用的精通候选并保留原套装；这是本地实验选择，不是作者对柳队的精确配盘建议或高配门槛已满足。',
  },
  {
    id: 'prydwen-claret32-norma-rina',
    agentId: 'agent-claret',
    exactMemberSets: [['agent-claret', 'agent-norma', 'agent-rina']],
    potentialMinimumByAgentId: {},
    mainStats: {
      '4': ['crit_rate'],
      '5': ['pen_ratio'],
      '6': ['def_percent', 'atk_percent'],
    },
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-34200'],
      secondarySetIds: ['set-puffer-electro'],
      sourceText: '克拉蕾+诺姆+丽娜；荆棘玫瑰4+河豚电音2；4暴击、5穿透、6防御。',
    },
    source: claretNormaRinaSource,
    boundary:
      '仅用于来源精确三人。6号攻击作为无来源固定防御盘时的合法库存备选，不冒充作者首选；作者全队百分比只作观察，不成为当前强度档、Formal 伤害或完整循环。',
  },
  {
    id: 'prydwen-claret32-koleda-rina',
    agentId: 'agent-claret',
    exactMemberSets: [['agent-claret', 'agent-koleda', 'agent-rina']],
    potentialMinimumByAgentId: {},
    mainStats: {
      '4': ['crit_rate'],
      '5': ['pen_ratio'],
      '6': ['def_percent', 'atk_percent'],
    },
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-34200'],
      secondarySetIds: ['set-woodpecker-electro', 'set-puffer-electro'],
      sourceText: '克拉蕾+珂蕾妲+丽娜；荆棘玫瑰4+啄木鸟/河豚2。',
    },
    source: claretKoledaRinaSource,
    boundary:
      '珂蕾妲提供击破替代方向；潜能收益仍归属珂蕾妲真实接受者。精确成员与套装条件不证明当前强度档、固定毁伤次数或完整循环。',
  },
  {
    id: 'miyoushe-77017654-yanagi-remielle-velina-disorder',
    agentId: 'agent-yanagi',
    exactMemberSets: [['agent-remielle', 'agent-velina', 'agent-yanagi']],
    potentialMinimumByAgentId: {},
    mainStats: {
      '4': ['anomaly_proficiency'],
      '5': ['pen_ratio', 'electric_dmg'],
      '6': ['anomaly_mastery', 'energy_regen'],
    },
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-freedom-blues'],
      secondarySetIds: ['set-phaethons-melody'],
      sourceText: '柳优选4自由+2法厄同、5号穿透&电伤/6号掌控&回能。',
    },
    source: {
      postId: '77017654',
      url: 'https://www.miyoushe.com/zzz/article/77017654',
      contentHash: '61077E8797FA13E43CF1BB22398D6F945B468A6057A92BD5B541A7004F302003',
      bodyHash: '93079E5DABA56EC66D9227F96A3284805B826AFBDF4606482F41ACAF07097CB0',
      sourceVersion: '3.1',
      targetVersion: '3.1',
      locator: {
        kind: 'structured_text_span',
        text: '77017654:text:0153-0156；text:0156 spanSha256=6B3DB292378177D1C711F251CE69D45868F146EA7CBA9FD3063F6F7A1668F380；丹维柳精确队，柳自由4法厄同2、5穿透/电伤、6掌控/回能。',
      },
    },
    boundary:
      '仅对来源丹维柳精确三人采用紊乱方向；保留两种5号和两种6号允许主词条，其他柳队及独立个人通用配装不变；来源讨论的2+1与持续异常交替不是自动已达成事实。',
  },
  ...reviewedImageDiscDirections,
  reviewedCissiaSeedDiscDirection,
  { ...reviewedEvelynDialynDiscDirection, retainBasePlans: true },
  {
    id: 'reviewed-qingyi-crit-team-king',
    agentId: 'agent-qingyi',
    exactMemberSets: [],
    teamCondition: 'standard-direct-damage',
    potentialMinimumByAgentId: {},
    retainBasePlans: true,
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-king-of-the-summit'],
      secondarySetIds: ['set-shockstar-disco', 'set-swing-jazz'],
      sourceText:
        '山大王 4 件 + 震星迪斯科 / 摇摆爵士 2 件（暴击输出队；自身暴击达到50%时提供完整暴伤增益）',
    },
    source: {
      postId: 'prydwen-qingyi',
      url: getReviewedAdditionalDiscSources('agent-qingyi')[0]!.url,
      contentHash: getReviewedAdditionalDiscSources('agent-qingyi')[0]!.contentHash,
      bodyHash: getReviewedAdditionalDiscSources('agent-qingyi')[0]!.contentHash,
      sourceVersion: '1.5',
      targetVersion: '3.1',
      locator: {
        kind: 'structured_text_span',
        text: '山大王4+震星/摇摆2；暴击输出团队方向，装备者50%暴击提供完整额外暴伤。',
      },
    },
    boundary:
      '按输出类型采用候选方向；不假定50%暴击已达到、同名效果叠加或增益常驻，震星等库存方案仍保留在单人备选。',
  },
  ...(['direct-damage', 'anomaly-damage'] as const).map(
    (teamCondition): ReviewedTeamDiscDirection => ({
      id: `miyoushe-76974843-rina-${teamCondition}`,
      agentId: 'agent-rina',
      exactMemberSets: [],
      teamCondition,
      potentialMinimumByAgentId: { 'agent-rina': 1 },
      mainStats: {
        '4': [teamCondition === 'direct-damage' ? 'crit_rate' : 'anomaly_proficiency'],
        '5': ['pen_ratio'],
        '6': ['energy_regen'],
      },
      subStatWeights:
        teamCondition === 'direct-damage'
          ? { crit_rate: 1, crit_dmg: 1, atk_percent: 1 }
          : { anomaly_proficiency: 1, atk_percent: 1 },
      // The archived paragraph explicitly names these candidates by team type.
      // Their order is not an authored ranking or a numerical weight.
      subStatCandidates:
        teamCondition === 'direct-damage'
          ? ['crit_rate', 'crit_dmg', 'atk_percent']
          : ['anomaly_proficiency', 'atk_percent'],
      setPlan: {
        pattern: '4+2',
        primarySetIds: ['set-moonlight-lullaby'],
        secondarySetIds: ['set-puffer-electro'],
        sourceText: '月光骑士颂 4 件 + 河豚电音 2 件（潜能已解锁；按主输出方向选择词条）',
      },
      source: {
        postId: '76974843',
        url: 'https://www.miyoushe.com/zzz/article/76974843',
        contentHash: '596543e5fe6974a2006ad1e81ceb1b23c923626fc6f33346793c8c9d3161e39a',
        bodyHash: '25785f506e60d0c6fd0867b626a24f1e815c0a0c57ae21ad3634715363c438ff',
        sourceVersion: '3.1',
        targetVersion: '3.1',
        locator: {
          kind: 'structured_text_span',
          text: '潜能影像解锁01获得全部机制补强；月光4河豚2，直伤队暴击、异常队精通，5穿透6回能。',
        },
      },
      boundary:
        '按队内明确输出类型采用潜能分支；混合输出与未知队型保留通用方向。副属性等权是候选策略，不是作者精确权重。',
    }),
  ),
  {
    id: 'miyoushe-74153268-nangong-aria-phaethons-melody',
    agentId: 'agent-nangong',
    teamCondition: 'aria',
    exactMemberSets: [['agent-aria', 'agent-nangong', 'agent-sunna']],
    potentialMinimumByAgentId: {},
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-phaethons-melody'],
      secondarySetIds: ['set-freedom-blues', 'set-chaos-jazz'],
      sourceText:
        '法厄同之歌 4 件 + 自由蓝调 / 混沌爵士 2 件（原2.7攻略：适合爱芮队伍使用；按爱芮在队条件选择）',
    },
    source: nangongSource,
    boundary: nangongBoundary,
  },
  {
    id: 'miyoushe-74153268-nangong-anomaly-support-astral-voice',
    agentId: 'agent-nangong',
    teamCondition: 'other-anomaly-support',
    retainBasePlans: true,
    exactMemberSets: [
      ['agent-miyabi', 'agent-nangong', 'agent-yuzuha'],
      ['agent-miyabi', 'agent-nangong', 'agent-nicole'],
      ['agent-alice', 'agent-nangong', 'agent-yuzuha'],
      ['agent-yanagi', 'agent-nangong', 'agent-yuzuha'],
    ],
    potentialMinimumByAgentId: {},
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-astral-voice'],
      secondarySetIds: ['set-phaethons-melody'],
      sourceText:
        '静听嘉音 4 件 + 法厄同之歌 2 件（原2.7攻略：其余异常队伍需搭配支援位，通过快速支援叠加增伤；按异常输出与支援在队条件选择）',
      purpose: 'conditional',
      condition: {
        sourceId: 'miyoushe-74153268-nangong-anomaly-support-astral-voice',
        sourceUrl: nangongSource.url,
        sourceTextVerified: true,
        sourceVersion: nangongSource.sourceVersion ?? undefined,
        contentHash: nangongSource.contentHash,
        rule: {
          kind: 'teammate_specialty_and_action',
          specialties: ['anomaly'],
          action: 'team_quick_assist',
        },
      },
    },
    source: nangongSource,
    boundary: nangongBoundary,
  },
  {
    id: 'miyoushe-76994144-nekomata-sunna-white-water-ballad',
    agentId: 'agent-nekomata',
    exactMemberSets: [
      ['agent-nekomata', 'agent-norma', 'agent-sunna'],
      ['agent-nekomata', 'agent-dialyn', 'agent-sunna'],
    ],
    potentialMinimumByAgentId: nekomataPotentialOne,
    mainStats: { '5': ['physical_dmg', 'atk_percent', 'pen_ratio'] },
    additionalSources: [nekomataImageSource],
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-white-water-ballad'],
      secondarySetIds: ['set-puffer-electro', 'set-branch-blade-song', 'set-woodpecker-electro'],
      sourceText: source.locator.text,
    },
    source,
    boundary: nekomataDirectionsBoundary,
  },
  {
    id: 'miyoushe-76994144-nekomata-astra-woodpecker-electro',
    agentId: 'agent-nekomata',
    exactMemberSets: [
      ['agent-nekomata', 'agent-norma', 'agent-astra'],
      ['agent-nekomata', 'agent-dialyn', 'agent-astra'],
    ],
    potentialMinimumByAgentId: nekomataPotentialOne,
    mainStats: { '5': ['physical_dmg', 'atk_percent', 'pen_ratio'] },
    additionalSources: [nekomataImageSource],
    setPlan: {
      pattern: '4+2',
      primarySetIds: ['set-woodpecker-electro'],
      // The source names Woodpecker as the four-piece choice in this branch,
      // so it cannot also be manufactured into its own two-piece alternative.
      secondarySetIds: ['set-puffer-electro', 'set-branch-blade-song'],
      sourceText: source.locator.text,
    },
    source,
    boundary: nekomataDirectionsBoundary,
  },
]

function sameMembers(left: readonly string[], right: readonly string[]) {
  if (left.length !== right.length) return false
  const sortedLeft = [...left].sort()
  const sortedRight = [...right].sort()
  return sortedLeft.every((member, index) => member === sortedRight[index])
}

function observedPotential(agentId: string, context: ReviewedTeamDiscConditionContext) {
  if (!supportsPotentialImage(agentId)) return 0
  const value = context.agentStateById?.[agentId]?.potentialImage
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6
    ? value
    : null
}

/**
 * Source prerequisites use observed or explicitly selected potential, never
 * the numeric planner's default. Freeze unknown as null; agents without the
 * capability retain a neutral zero identity.
 */
export function reviewedTeamPotentialByAgentId(context: ReviewedTeamDiscConditionContext) {
  return Object.fromEntries(
    [...new Set(context.memberIds ?? [])]
      .sort()
      .map((agentId) => [agentId, observedPotential(agentId, context)]),
  ) as Record<string, number | null>
}

/** Observed identity used by direction matching and Build Intent fingerprints. */
export function reviewedTeamMindscapeByAgentId(context: ReviewedTeamDiscConditionContext) {
  return Object.fromEntries(
    [...new Set(context.memberIds ?? [])].sort().map((agentId) => {
      const value = context.agentStateById?.[agentId]?.mindscape
      return [
        agentId,
        typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 6
          ? value
          : null,
      ]
    }),
  ) as Record<string, number | null>
}

/** Resolves only exact, source-declared team branches; it never expands a pair. */
export function resolveReviewedTeamDiscDirections(
  agentId: string,
  context: ReviewedTeamDiscConditionContext,
): AppliedReviewedTeamDiscDirection[] {
  const members = context.memberIds
  if (!members || members.length !== 3 || new Set(members).size !== 3) return []
  const selectedDirectionId = context.selectedDirectionIdByAgentId?.[agentId]
  const rated = selectedDirectionId && findRatedTeamDiscDirection(members, selectedDirectionId)
  if (selectedDirectionId && rated) {
    const pair = rated.pairs.find((row) => row.agentId === agentId)
    if (!pair) return []
    return [
      {
        id: selectedDirectionId,
        agentId,
        exactMemberIds: [members[0]!, members[1]!, members[2]!],
        effectivePotentialByAgentId: {},
        potentialMinimumByAgentId: {},
        effectiveMindscapeByAgentId: {},
        setPlan: {
          pattern: '4+2',
          primarySetIds: [pair.four],
          secondarySetIds: [pair.two],
          sourceText: '该阵容评分采用的驱动盘套装。',
        },
        source: {
          postId: rated.playId,
          url: 'https://sodaterminal.com/loadouts/team',
          contentHash: rated.evidence,
          hashBasis: 'reviewed_claim',
          sourceVersion: '3.4',
          targetVersion: '3.4',
          localReviewedAt: '2026-12-05T00:00:00.000Z',
          locator: { kind: 'rating_evidence', text: rated.playId },
        },
        boundary: '按评级实装的盘套匹配当前仓库，实际属性以用盘结果为准。',
      },
    ]
  }
  const explicitGuide = selectedDirectionId?.startsWith(explicitGuideTeamDiscPrefix) ?? false
  const sourceDirectionId = explicitGuide
    ? selectedDirectionId?.slice(explicitGuideTeamDiscPrefix.length)
    : selectedDirectionId
  if (explicitGuide && !sourceDirectionId) return []
  const observedMindscapes = reviewedTeamMindscapeByAgentId(context)
  return reviewedTeamDiscDirections.flatMap((direction) => {
    if (direction.agentId !== agentId) return []
    // An explicit choice is exclusive even for branches that ordinarily need no choice.
    if (sourceDirectionId && sourceDirectionId !== direction.id) return []
    if (direction.requiresExplicitSelection && sourceDirectionId !== direction.id) return []
    if (
      Object.entries(direction.requiredGuideByAgentId ?? {}).some(([id, guideId]) => {
        const selected = context.selectedDirectionIdByAgentId?.[id]
        return selected !== guideId && selected !== explicitGuideTeamDiscPrefix + guideId
      })
    )
      return []
    if (
      Object.entries(direction.mindscapeRangeByAgentId ?? {}).some(([id, range]) => {
        const value = observedMindscapes[id]
        return value == null || value < range.minimum || value > range.maximum
      })
    )
      return []
    let exactMemberIds = direction.exactMemberSets.find((candidate) =>
      sameMembers(candidate, members),
    )
    if (
      members.includes(agentId) &&
      direction.requiredMemberIds?.every((id) => members.includes(id))
    ) {
      exactMemberIds = [...members] as [string, string, string]
    }
    if (members.includes(agentId) && direction.teamCondition) {
      const teammateSpecialties = currentAssetProjection.agents
        .filter(({ stableId }) => stableId !== agentId && members.includes(stableId))
        .map(({ specialty }) => specialty)
      const standardDirect = teammateSpecialties.some(
        (role) => role === 'damage' || role === 'rupture',
      )
      const direct = standardDirect || teammateSpecialties.includes('armorer')
      const anomaly = teammateSpecialties.includes('anomaly')
      const matches =
        direction.teamCondition === 'aria'
          ? members.includes('agent-aria')
          : direction.teamCondition === 'direct-damage'
            ? direct && !anomaly
            : direction.teamCondition === 'standard-direct-damage'
              ? standardDirect && !anomaly
              : direction.teamCondition === 'anomaly-damage'
                ? anomaly && !direct
                : !members.includes('agent-aria') &&
                  anomaly &&
                  teammateSpecialties.includes('support')
      if (matches) exactMemberIds = [...members] as [string, string, string]
    }
    if (!exactMemberIds) return []
    const effectivePotentialByAgentId: Record<string, number> = {}
    for (const [id, minimum] of Object.entries(direction.potentialMinimumByAgentId).sort()) {
      const potential = observedPotential(id, context)
      if (potential === null || potential < minimum) return []
      effectivePotentialByAgentId[id] = potential
    }
    return [
      {
        id: explicitGuide ? selectedDirectionId! : direction.id,
        agentId: direction.agentId,
        setPlan: {
          ...direction.setPlan,
          primarySetIds: [...direction.setPlan.primarySetIds],
          secondarySetIds: [...direction.setPlan.secondarySetIds],
        },
        source: direction.source,
        boundary: direction.boundary,
        mainStats: direction.mainStats,
        ...(direction.wEngineIdsByAgentId && {
          wEngineIdsByAgentId: direction.wEngineIdsByAgentId,
        }),
        subStatWeights: direction.subStatWeights,
        subStatCandidates: direction.subStatCandidates,
        targetPanelPolicy: direction.targetPanelPolicy,
        objective: direction.objective,
        additionalSources: direction.additionalSources,
        retainBasePlans: !explicitGuide && direction.retainBasePlans,
        exactMemberIds: [...exactMemberIds],
        potentialMinimumByAgentId: { ...direction.potentialMinimumByAgentId },
        effectivePotentialByAgentId,
        effectiveMindscapeByAgentId: Object.fromEntries(
          Object.keys(direction.mindscapeRangeByAgentId ?? {}).map((id) => [
            id,
            observedMindscapes[id] ?? null,
          ]),
        ),
      },
    ]
  })
}
