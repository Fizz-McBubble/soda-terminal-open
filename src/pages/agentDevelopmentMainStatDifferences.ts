import type { DriveDisc } from '../domain/schemas'
import { getCandidateStatLabels } from '../application/publicCandidateLabels'
import { getAppLocale } from '../i18n/locale'
import { resolveDisplayStatLabel } from '../i18n/entityDictionary'

/** Compare recorded values against targets supplied by the private Query. */
export function agentDevelopmentMainStatDifferences(
  recommendedMainStats: Record<'4' | '5' | '6', readonly string[]>,
  discs: readonly DriveDisc[],
) {
  const isEn = getAppLocale() === 'en'
  return ([4, 5, 6] as const).flatMap((slot) => {
    const recommended = recommendedMainStats[String(slot) as '4' | '5' | '6']
    const actual = discs.find((disc) => disc.slot === slot)?.mainStat
    if (!actual || !recommended.length || recommended.includes(actual)) return []
    const [actualRaw] = getCandidateStatLabels([actual], '主词条')
    const actualLabel = isEn
      ? resolveDisplayStatLabel(actualRaw ?? actual, { statKey: actual, locale: 'en' })
      : actualRaw
    const recommendedLabels = getCandidateStatLabels([...recommended], '主词条').map((label, i) =>
      isEn ? resolveDisplayStatLabel(label, { statKey: recommended[i], locale: 'en' }) : label,
    )
    if (isEn) {
      return [`Slot ${slot}: ${actualLabel} (recommended: ${recommendedLabels.join(' or ')})`]
    }
    return [`${slot}号位：${actualLabel}（建议${recommendedLabels.join('或')}）`]
  })
}
