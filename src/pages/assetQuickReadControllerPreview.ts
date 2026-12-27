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

const issueDescriptions: Readonly<Record<string, string>> = {
  invalid_snapshot_hash: 'The snapshot checksum is invalid.',
  invalid_capture_time: 'The capture time is invalid.',
  invalid_snapshot: 'The snapshot format, version or read scope is unsupported.',
  public_disc_catalog_unavailable: 'The Drive Disc catalog or its rules could not be verified.',
  native_decode_issues: 'A Drive Disc or read response could not be decoded.',
  invalid_response_observation: 'A read response has an unexpected identity or status.',
  count_mismatch: 'The records or rarity totals do not match the asset counts.',
  invalid_asset_field: 'An asset field is missing or outside its allowed range.',
  duplicate_uid: 'Two items have the same instance ID.',
  unknown_disc_catalog: 'The Drive Disc set is unrecognized.',
  unsupported_disc_catalog: 'The Drive Disc rarity or slot is unsupported.',
  unknown_main_stat: 'The Drive Disc main stat is unrecognized.',
  invalid_main_stat_value: 'The main stat value, multiplier or slot does not match the disc rules.',
  invalid_substat: 'A substat, base value or upgrade multiplier is invalid.',
  invalid_substat_progression:
    'The substat count or number of upgrades does not match the disc level.',
  rarity_count_mismatch: 'The rarity counts do not match the catalog records.',
  invalid_standard_disc_import: 'The converted discs failed the standard import checks.',
  empty_observation: 'There are no asset records to review.',
  snapshot_update_required:
    'This result needs a Quick Read update. Export it now and review it after updating. Your account is unchanged.',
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
          : '部分驱动盘记录未通过校验，请查看下方原因。'
        : isEn
          ? `S-Rank ${ranks.S} · A-Rank ${ranks.A} · B-Rank ${ranks.B}. Only S-Rank discs are used for builds and analysis.`
          : `S 级 ${ranks.S} 张 · A 级 ${ranks.A} 张 · B 级 ${ranks.B} 张。配装与分析只使用 S 级盘。`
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
  const issues = candidate.issues.map((issue) =>
    issue.code === 'native_decode_issues' && originalFileNeeded
      ? {
          ...issue,
          message: isEn
            ? 'Choose Check original file and select the JSON exported from the original read.'
            : '请点「核对原文件」，选择第一次读取后导出的原始 JSON。',
        }
      : isEn
        ? {
            ...issue,
            message: [
              issue.index !== undefined ? `Record ${issue.index + 1}.` : '',
              issueDescriptions[issue.code] ?? 'This record needs review.',
            ]
              .filter(Boolean)
              .join(' '),
          }
        : issue,
  )
  const groups = new Map<string, number>()
  for (const issue of issues) {
    const label =
      issue.kind === 'discs' &&
      ['duplicate_uid', 'unknown_disc_catalog', 'unsupported_disc_catalog'].includes(issue.code)
        ? isEn
          ? 'Drive Disc identity needs review'
          : '驱动盘身份需核对'
        : ['unknown_main_stat', 'invalid_substat'].includes(issue.code)
          ? isEn
            ? 'Drive Disc stats need review'
            : '驱动盘词条需核对'
          : issue.message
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
    removableDiscs: plan?.summary.removableDiscs ?? 0,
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
                  ? `Previously entered progression fields to update: ${plan.summary.syncedManualProgressionFields}`
                  : `更新已录入养成资料 ${plan.summary.syncedManualProgressionFields} 项`
                : '',
              plan.summary.protectedFields
                ? isEn
                  ? `Existing progression fields to keep: ${plan.summary.protectedFields}`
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
                    ? `Keep ${plan.summary.protectedFields} existing progression fields.`
                    : `保留 ${plan.summary.protectedFields} 项现有养成记录。`,
                ]
              : []),
            ...(plan.summary.syncedManualProgressionFields
              ? [
                  isEn
                    ? `Update ${plan.summary.syncedManualProgressionFields} previously entered progression fields.`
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
                    .map(([label, value]) => `${label} ${value ?? 'Unobserved'}`)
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
