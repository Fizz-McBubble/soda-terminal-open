import { snapshotRegionLabel } from '../assetQuickRead/gameRegion'
import { getAppLocale, type AppLocale } from '../i18n/locale'
import { resolveAgentName, resolveWEngineName } from '../i18n/entityDictionary'
import type { AssetQuickReadPreview } from './AssetQuickReadEntry'
import type { AssetQuickReadCandidate } from '../assetQuickRead/snapshotAdapter'
import type { AssetQuickReadImportPlan } from '../assetQuickRead/accountImport'
import { isUnverifiedPendingAssetSnapshot } from '../assetQuickRead/snapshotRecovery'

export type Reviewed = {
  raw: unknown
  candidate: AssetQuickReadCandidate
  plan: AssetQuickReadImportPlan | null
  live?: boolean
  recoveryFull?: boolean
  issue?: string
}

const issueDescriptions: Readonly<Record<string, readonly [string, string]>> = {
  invalid_snapshot_hash: [
    '无法确认读取结果是否完整，请重新读取。',
    'Quick Read could not verify that the result is intact. Run it again.',
  ],
  invalid_capture_time: [
    '读取时间无效，请重新读取。',
    'The read time is invalid. Run Quick Read again.',
  ],
  invalid_snapshot: [
    '当前版本无法打开这份文件，请选择资产快读导出的原始 JSON。',
    'This version cannot open the file. Choose the original JSON exported by Quick Read.',
  ],
  public_disc_catalog_unavailable: [
    '暂时无法检查驱动盘资料，请刷新页面后重试。',
    'Drive Disc information is unavailable. Refresh the page and try again.',
  ],
  native_decode_issues: [
    '部分资产无法识别，请重新读取。',
    'Quick Read could not identify some items. Run it again.',
  ],
  invalid_response_observation: [
    '无法确认游戏返回的资产资料，请重新读取。',
    'Quick Read could not verify the game data. Run it again.',
  ],
  count_mismatch: [
    '驱动盘总数与实际记录或各级数量不符。',
    'The Drive Disc total does not match the records or the counts by rank.',
  ],
  invalid_asset_field: [
    '部分资料缺失或数值超出范围。',
    'Some details are missing or out of range.',
  ],
  duplicate_uid: ['同一张驱动盘出现了多次。', 'The same Drive Disc appears more than once.'],
  unknown_disc_catalog: ['未能识别驱动盘套装。', 'The Drive Disc set is unrecognized.'],
  unsupported_disc_catalog: [
    '未能识别驱动盘的品质或号位。',
    'Quick Read could not identify the Drive Disc rank or slot.',
  ],
  unknown_main_stat: ['未能识别主词条。', 'Quick Read could not identify the main stat.'],
  invalid_main_stat_value: [
    '主词条或数值与驱动盘的品质、号位不符。',
    'The main stat or its value does not match the disc’s rank or slot.',
  ],
  invalid_substat: [
    '副词条、数值或强化次数有误。',
    'A substat, its value or its number of upgrades is incorrect.',
  ],
  invalid_substat_progression: [
    '副词条数量或强化次数与驱动盘等级不符。',
    'The substat count or number of upgrades does not match the disc level.',
  ],
  rarity_count_mismatch: [
    '各级驱动盘数量与实际记录不符。',
    'The Drive Disc counts by rank do not match the records.',
  ],
  invalid_standard_disc_import: [
    '驱动盘资料无法导入，请重新读取。',
    'The Drive Discs cannot be imported. Run Quick Read again.',
  ],
  empty_observation: ['没有可检查的资产记录。', 'There are no asset records to review.'],
  snapshot_update_required: [
    '当前版本还无法导入这份结果。可先导出文件，等资产快读更新后重新检查。账户未修改。',
    'This version cannot import the result yet. Export the file and review it after Quick Read is updated. Your account is unchanged.',
  ],
}
export function quickReadImportNotice(isEn: boolean, removedDiscs = 0) {
  if (removedDiscs > 0)
    return isEn
      ? 'Soda saves a backup first. Removal only affects this device. Agent progress and Drive Discs are updated, tags stay intact, and you can edit later.'
      : '导入前自动备份。移除只影响本机。更新代理人养成和驱动盘，保留盘标签，之后仍可编辑。'
  return isEn
    ? 'Soda saves a backup first. You can edit the imported Agent progress and Drive Discs. Tags and anything not read are kept.'
    : '导入前自动备份。更新读到的代理人养成和驱动盘，保留其余资料和盘标签。导入后可编辑。'
}

export function previewOf(
  review: Reviewed,
  locale: AppLocale = getAppLocale(),
): AssetQuickReadPreview {
  const isEn = locale === 'en'
  const { candidate, plan } = review
  const ranks = { S: 0, A: 0, B: 0 }
  for (const { rarity } of candidate.discs.discs) {
    if (rarity === 'S' || rarity === 'A' || rarity === 'B') ranks[rarity] += 1
  }
  const ranksVerified =
    ranks.S === candidate.counts.sDiscs && ranks.S + ranks.A + ranks.B === candidate.counts.discs
  const countMismatch = candidate.issues.some(
    ({ code }) => code === 'count_mismatch' || code === 'rarity_count_mismatch',
  )
  const rankSummary =
    countMismatch || (!ranksVerified && !candidate.issues.length)
      ? isEn
        ? 'The Drive Disc total or rank counts do not match the records. Run Quick Read again.'
        : '驱动盘总数或各级数量与记录不符，请重新读取。'
      : !ranksVerified
        ? isEn
          ? 'Some Drive Disc records could not be verified. See the issues below.'
          : '部分驱动盘记录未通过检查，请查看下方原因。'
        : isEn
          ? `S-Rank ${ranks.S} · A-Rank ${ranks.A} · B-Rank ${ranks.B}. Only S-Rank discs are used for builds and analysis.`
          : `S 级 ${ranks.S} 张 · A 级 ${ranks.A} 张 · B 级 ${ranks.B} 张。配装与分析只使用 S 级盘。`
  // Compare the read with the current inventory, even if import will keep missing discs.
  const previousCount = plan?.importable
    ? plan.summary.updatedDiscs + plan.summary.retainedDiscs + plan.summary.removedDiscs
    : undefined
  const inferred = plan?.summary.inferredDiscLinks ?? 0
  const inferredSummary = inferred
    ? isEn
      ? `Quick Read inferred ${inferred} ${inferred === 1 ? 'match' : 'matches'} to earlier scans from identical disc stats`
      : `根据相同属性推断，${inferred} 张驱动盘与旧扫描记录匹配`
    : ''
  const marks = Object.values(candidate.gameMarks ?? {})
  const locked = marks.filter((m) => m === 'locked').length
  const discarded = marks.filter((m) => m === 'discarded').length
  const clear = marks.filter((m) => m === 'clear').length
  const unknown = Math.max(candidate.counts.discs, marks.length) - locked - discarded - clear
  const markSummary = marks.length
    ? [
        isEn
          ? `Game marks · ${locked} locked · ${discarded} discarded · ${clear} unmarked${unknown ? ' · ' + unknown + ' unverified' : ''}`
          : `游戏标记 · 锁定 ${locked} · 弃置 ${discarded} · 未标记 ${clear}${unknown ? ' · 待核对 ' + unknown : ''}`,
      ]
    : []
  const originalFileNeeded = isUnverifiedPendingAssetSnapshot(review.raw)
  const issues = candidate.issues.map((issue) => {
    const description =
      issue.code === 'native_decode_issues' && originalFileNeeded
        ? isEn
          ? 'Choose Check original file and select the JSON exported from the original read.'
          : '请点「核对原文件」，选择第一次读取后导出的原始 JSON。'
        : (issueDescriptions[issue.code]?.[isEn ? 1 : 0] ??
          (isEn ? 'This record needs review.' : '这条记录需要核对。'))
    const position =
      issue.index === undefined
        ? ''
        : isEn
          ? `Record ${issue.index + 1}. `
          : `第 ${issue.index + 1} 条记录：`
    return { ...issue, description, message: position + description }
  })
  const groups = new Map<string, number>()
  for (const issue of issues) {
    const label =
      issue.kind === 'discs' &&
      ['duplicate_uid', 'unknown_disc_catalog', 'unsupported_disc_catalog'].includes(issue.code)
        ? isEn
          ? 'Drive Disc records need review'
          : '驱动盘记录需核对'
        : ['unknown_main_stat', 'invalid_substat'].includes(issue.code)
          ? isEn
            ? 'Drive Disc stats need review'
            : '驱动盘词条需核对'
          : issue.description
    groups.set(label, (groups.get(label) ?? 0) + 1)
  }
  const retainedAreas = candidate.retainedObservationAreas?.map((area) =>
    area === 'agents' ? (isEn ? 'Agent progression' : '代理人养成') : isEn ? 'W-Engine' : '音擎',
  )
  const retainedSummary = retainedAreas?.length
    ? [
        isEn
          ? `Some ${retainedAreas.join(' and ')} data was not read. Existing records are kept.`
          : `部分${retainedAreas.join('、')}资料未读取，本次保留原记录。`,
      ]
    : []
  return {
    snapshotId: candidate.snapshotSha256,
    ...(candidate.gameRegion
      ? { regionLabel: snapshotRegionLabel(candidate.gameRegion, isEn) }
      : {}),
    ...(review.live ? { liveCapture: true } : {}),
    counts: { agents: candidate.counts.importableAgents, discs: candidate.counts.discs },
    ...(previousCount !== undefined &&
    Number.isSafeInteger(previousCount) &&
    ranksVerified &&
    !countMismatch
      ? { previousDiscCount: previousCount }
      : {}),
    removedDiscs: plan?.summary.removedDiscs ?? 0,
    compactSummary: [
      rankSummary,
      ...markSummary,
      ...retainedSummary,
      ...(plan
        ? [
            isEn
              ? `Drive Discs: ${plan.summary.newDiscs} new, ${plan.summary.updatedDiscs} updated${plan.summary.removedDiscs ? `, ${plan.summary.removedDiscs} removed locally` : ''}${plan.summary.retainedDiscs ? `, ${plan.summary.retainedDiscs} retained` : ''}.`
              : `驱动盘新增 ${plan.summary.newDiscs} 张、更新 ${plan.summary.updatedDiscs} 张${plan.summary.removedDiscs ? `、本机移除 ${plan.summary.removedDiscs} 张` : ''}${plan.summary.retainedDiscs ? `、保留 ${plan.summary.retainedDiscs} 张` : ''}。`,
            [
              plan.summary.syncedManualProgressionFields
                ? isEn
                  ? `Manually entered progression details to update: ${plan.summary.syncedManualProgressionFields}`
                  : `更新已录入养成资料 ${plan.summary.syncedManualProgressionFields} 项`
                : '',
              plan.summary.protectedFields
                ? isEn
                  ? `Existing progression details to keep: ${plan.summary.protectedFields}`
                  : `保留现有养成记录 ${plan.summary.protectedFields} 项`
                : '',
              inferredSummary,
            ]
              .filter(Boolean)
              .join(isEn ? '. ' : '；'),
          ]
        : []),
    ].filter(Boolean),
    validSummary: [
      rankSummary,
      ...markSummary,
      ...retainedSummary,
      ...(plan
        ? [
            isEn
              ? `Drive Discs: add ${plan.summary.newDiscs}, update ${plan.summary.updatedDiscs}${plan.summary.removedDiscs ? `, remove ${plan.summary.removedDiscs} locally` : ''}${plan.summary.retainedDiscs ? `, keep ${plan.summary.retainedDiscs}` : ''}.`
              : `将新增 ${plan.summary.newDiscs} 张、更新 ${plan.summary.updatedDiscs} 张驱动盘${plan.summary.removedDiscs ? `，从本机移除 ${plan.summary.removedDiscs} 张旧盘` : ''}${plan.summary.retainedDiscs ? `；保留 ${plan.summary.retainedDiscs} 张原有驱动盘` : ''}。`,
            ...(plan.summary.protectedFields
              ? [
                  isEn
                    ? `Keep ${plan.summary.protectedFields} existing progression details.`
                    : `保留 ${plan.summary.protectedFields} 项现有养成记录。`,
                ]
              : []),
            ...(plan.summary.syncedManualProgressionFields
              ? [
                  isEn
                    ? `Update ${plan.summary.syncedManualProgressionFields} manually entered progression details.`
                    : `将更新 ${plan.summary.syncedManualProgressionFields} 项已录入养成资料。`,
                ]
              : []),
            ...(inferredSummary ? [inferredSummary + (isEn ? '.' : '。')] : []),
          ]
        : []),
    ],
    issues: [...issues.map((issue) => issue.message), ...(review.issue ? [review.issue] : [])],
    issueSummary: [
      ...(issues.length > 3
        ? [...groups].map(([label, count]) =>
            count > 1 ? (isEn ? `${label} (items: ${count})` : `${label}：${count} 项`) : label,
          )
        : issues.map((issue) => issue.message)),
      ...(review.issue ? [review.issue] : []),
    ],
    agents: candidate.agents.map((agent) => {
      const skills = agent.fields.skillLevels
      return {
        agentId: agent.agentId,
        name: resolveAgentName(agent.agentId, agent.name, locale),
        level: agent.fields.level,
        mindscape: agent.fields.mindscape,
        ...(skills
          ? {
              skills: isEn
                ? [
                    ['Basic', skills.basic],
                    ['Dodge', skills.dodge],
                    ['Assist', skills.assist],
                    ['Special', skills.special],
                    ['Chain', skills.chain],
                    [
                      'Core',
                      skills.core == null
                        ? null
                        : skills.core === 1
                          ? 'Locked'
                          : String.fromCharCode(64 + skills.core - 1),
                    ],
                  ]
                    .map(([label, value]) => `${label} ${value ?? 'Not read'}`)
                    .join(' · ')
                : `普攻 ${skills.basic ?? '未读取'} · 闪避 ${skills.dodge ?? '未读取'} · 支援 ${skills.assist ?? '未读取'} · 特殊 ${skills.special ?? '未读取'} · 连携 ${skills.chain ?? '未读取'} · 核心 ${skills.core == null ? '未读取' : skills.core === 1 ? '未解锁' : String.fromCharCode(64 + skills.core - 1)}`,
            }
          : {}),
        ...(agent.fields.wEngineDetails?.name
          ? {
              wEngine: resolveWEngineName(
                agent.fields.wEngineDetails.id ?? '',
                agent.fields.wEngineDetails.name,
                locale,
              ),
            }
          : {}),
      }
    }),
  }
}
