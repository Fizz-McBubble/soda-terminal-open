import { preparedTeamDeployment } from '../application/preparedTeamDeployment'
import { getAgentName as getAgentNameZh } from '../application/publicRosterNames'
import type { AppLocale } from '../i18n/locale'
import { reviewedCurrentRotationEnglish } from './reviewedCurrentRotationEnglish'
import { reviewedTeamRotationSummaries } from './teamRotationSummaryPresentation'

export type WorkbenchTeamRatingMeta = {
  kind: 'account' | 'catalog' | 'unverified'
  band?: string
  score?: number
  historicalReferenceOnly?: boolean
}

const rotationRowsByPlayId = new Map(
  reviewedTeamRotationSummaries.rows.map((row) => [row.playId, row]),
)
const rotationRowsByMembers = new Map<string, (typeof reviewedTeamRotationSummaries.rows)[number]>()
for (const row of reviewedTeamRotationSummaries.rows) {
  const key = [...row.memberIds].sort().join('|')
  if (!rotationRowsByMembers.has(key)) rotationRowsByMembers.set(key, row)
}

export function orderTeamMembersForWorkbench(
  memberIds: readonly string[],
  playId?: string | null,
): string[] {
  return preparedTeamDeployment(memberIds, playId)?.order ?? [...memberIds]
}

export function reviewedRotationConditionsForMembers(
  memberIds: readonly string[],
  playId: string | null | undefined,
  locale: AppLocale,
): string[] {
  const key = [...memberIds].sort().join('|')
  const row =
    (playId ? rotationRowsByPlayId.get(playId) : undefined) ?? rotationRowsByMembers.get(key)
  if (!row) return []
  if (locale === 'en') {
    const en = reviewedCurrentRotationEnglish(row)
    if (!en) return []
    return [en.opening, en.burst].filter((line): line is string => Boolean(line?.trim()))
  }
  return [row.opening, row.burst].filter((line): line is string => Boolean(line?.trim()))
}

export function formatWorkbenchTeamRatingNote(
  rating: WorkbenchTeamRatingMeta | undefined,
  fallbackNote: string | undefined,
  locale: AppLocale,
): string {
  if (locale !== 'en') return fallbackNote ?? ''
  if (!rating) {
    if (!fallbackNote) return ''
    return /[\u3400-\u9fff]/u.test(fallbackNote) ? '' : fallbackNote
  }
  const primary =
    rating.kind === 'catalog' && rating.band && rating.score !== undefined
      ? `Standard endgame rating ${rating.band} · ${rating.score}.`
      : rating.kind === 'account' && rating.band && rating.score !== undefined
        ? `Team reference rating ${rating.band} · ${rating.score}.`
        : rating.kind === 'account' && rating.band
          ? `Team reference rating ${rating.band}.`
          : 'Strength unverified; not included in strength comparisons.'
  const historical = rating.historicalReferenceOnly
    ? 'Derived from an earlier version reference; verify current applicability.'
    : ''
  return [primary, historical].filter(Boolean).join(' ')
}

const conditionalTitleEn: Readonly<Record<string, string>> = {
  丽娜穿透配装: 'PEN with Rina',
  琉音终结配装: 'Ultimates with Dialyn',
  穿透配装: 'Penetration Build',
}

const conditionalTargetEn: Readonly<Record<string, string>> = {
  '河豚电音2件，5号位穿透率': '2pc Puffer Electro and PEN Ratio on slot 5',
  '河豚电音4件，啄木鸟电音2件': '4pc Puffer Electro and 2pc Woodpecker Electro',
  '局外暴击率 124%（满核心技、精1蜃炎梦火、荆棘玫瑰4件）':
    'Out-of-combat CRIT Rate 124% (Max Core, R1 Dragonfire Mirage, 4pc Thorned Rose)',
}

const conditionalNoteEn: Readonly<Record<string, string>> = {
  '满级S级穿透盘提供24%，河豚电音再加8%。比较换盘后的双暴，爆发时保持丽娜的人偶在场。':
    'A maxed S-Rank PEN disc gives 24% and Puffer Electro adds 8%. Compare both CRIT stats and keep Rina’s dolls on the field during burst.',
  '琉音让艾莲更频繁地施放终结技。把后续输出放在河豚电音的攻击加成期间。':
    'Dialyn gives Ellen more Ultimates. Follow up while the Puffer Electro ATK buff is active.',
  '挽昼初始防御力达到 1,800 时，荆棘玫瑰提供 16% 暴击率。丽娜一影并带专属音擎时优先比较这套，爆发前让丽娜的人偶留在场上。':
    'Thorned Rose grants 16% CRIT Rate once Sunbringer reaches 1,800 initial DEF. Compare this build first when Rina is M1 with her signature W-Engine, and keep Rina’s dolls active before Sunbringer’s burst.',
}

export function localizeConditionalBuildDirection<
  T extends {
    title: string
    team: string
    target: string
    note: string
    engines: readonly string[]
    memberIds: readonly [string, string, string]
  },
>(
  direction: T,
  agentId: string,
  locale: AppLocale,
  agentName: (id: string, fallback: string) => string,
): T {
  if (locale !== 'en') return direction
  const teammates = direction.memberIds
    .filter((id) => id !== agentId)
    .map((id) => agentName(id, id))
  const localizeEngineClause = (clause: string) => {
    const parts = clause.split('携带')
    if (parts.length !== 2) return clause
    const owner =
      direction.memberIds.find(
        (id) => getAgentNameZh(id) === parts[0] || agentName(id, id) === parts[0],
      ) ?? ''
    const ownerLabel = owner ? agentName(owner, parts[0]) : parts[0]
    const knownEngines: Readonly<Record<string, string>> = {
      啜泣摇篮: 'Weeping Cradle',
      蜃炎梦火: 'Dragonfire Mirage',
    }
    const weapon = knownEngines[parts[1]!] ?? parts[1]!
    return `${ownerLabel} with ${weapon}`
  }
  return {
    ...direction,
    title: conditionalTitleEn[direction.title] ?? direction.title,
    team: teammates.length ? `With ${teammates.join(' & ')}` : direction.team,
    target: conditionalTargetEn[direction.target] ?? direction.target,
    note: conditionalNoteEn[direction.note] ?? direction.note,
    engines: direction.engines.map(localizeEngineClause),
  }
}
