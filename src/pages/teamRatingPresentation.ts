import type { TeamLoadoutOverviewFamily, TeamLoadoutOverviewItem } from './teamLoadoutOverviewTypes'
import { displayableLocalAnalysis, localAnalysisRatingLabel } from './teamLocalAnalysisPresentation'
import { getAppLocale } from '../i18n'
import {
  formatGraduatedTeamScore,
  formatTeamRating,
  genericTeamRatingScopeCopy,
} from './teamRatingText'

export function visibleGraduatedScore(item: TeamLoadoutOverviewItem) {
  const ranking = item.teamSystemRanking
  const score = ranking?.graduatedScore
  return score &&
    ranking.status === 'ranked' &&
    !item.historicalReferenceOnly &&
    item.mechanicValidity !== 'invalid' &&
    ranking.genericOrder?.sourceAuthority ===
      (score.unconfirmedBuildAgentIds
        ? 'verified_fixed_build'
        : score.ratingBasis === 'standardized_theory'
          ? 'standardized_theory_graduation'
          : 'independently_calibrated_graduation') &&
    ranking.genericOrder.band === score.band &&
    item.teamRatingBand === score.band &&
    Number.isSafeInteger(score.score) &&
    score.score >= 0
    ? score
    : null
}

export function referenceSummary(item: TeamLoadoutOverviewItem) {
  const en = getAppLocale() === 'en'
  const unrated = en ? 'Unrated' : '暂无评级'
  if (item.mechanicValidity === 'invalid' || item.historicalReferenceOnly) return unrated
  const graduated = visibleGraduatedScore(item)
  if (graduated) return formatGraduatedTeamScore(graduated)
  if (item.teamRatingBand === 'Experimental' || item.confidence === 'experimental') {
    return item.sourceConfirmed ? unrated : en ? 'Unverified' : '待验证'
  }
  if (!item.teamRatingBand) return unrated
  const generic = item.teamSystemRanking?.genericOrder
  if (generic) {
    if (
      item.teamSystemRanking?.status !== 'ranked' ||
      generic.status !== 'recommended' ||
      !generic.band ||
      !generic.confidence ||
      generic.band !== item.teamRatingBand ||
      generic.confidence !== item.confidence
    )
      return unrated
    if (generic.referenceInterval)
      return formatTeamRating(
        item.teamRatingBand,
        item.recommendationScore,
        generic.referenceInterval,
      )
  }
  const analysis = displayableLocalAnalysis(
    item.ratingAnalysis,
    item.teamRatingBand,
    item.confidence,
    item.mechanicValidity,
  )
  if (analysis) return localAnalysisRatingLabel(analysis, item.recommendationScore)
  return formatTeamRating(item.teamRatingBand, item.recommendationScore)
}

export function ratingLabel(item: TeamLoadoutOverviewItem) {
  return referenceSummary(item)
}

export function ratingTitle(item: TeamLoadoutOverviewItem) {
  const en = getAppLocale() === 'en'
  const genericTitle = en ? 'Generic archetype tier reference' : genericTeamRatingScopeCopy.title
  const score = visibleGraduatedScore(item)
  if (score)
    return score.unconfirmedBuildAgentIds
      ? genericTitle
      : en
        ? 'Graduated build rating for this playstyle'
        : '当前玩法的毕业配置评级'
  if (
    item.mechanicValidity === 'invalid' ||
    item.historicalReferenceOnly ||
    item.teamRatingBand === 'Experimental' ||
    item.confidence === 'experimental'
  )
    return undefined
  if (
    displayableLocalAnalysis(
      item.ratingAnalysis,
      item.teamRatingBand,
      item.confidence,
      item.mechanicValidity,
    )
  )
    return genericTitle
  if (item.inferredStrength)
    return en
      ? 'Reference tier only; consider enemies and stage buffs when choosing.'
      : '此搭配只有参考档位，选队时可结合敌人和关卡增益。'
  if (item.teamRatingBand) return genericTitle
  return undefined
}

export function teamRatingLabelTitle() {
  return genericTeamRatingScopeCopy.title
}

export function familyRatingLabel(
  _family: TeamLoadoutOverviewFamily,
  item: TeamLoadoutOverviewItem,
) {
  return ratingLabel(item)
}

export function variantAvailabilityLabel(status: TeamLoadoutOverviewItem['executionStatus']) {
  const en = getAppLocale() === 'en'
  switch (status) {
    case 'direct':
      return en ? 'Keep Current' : '保持当前配装'
    case 'adjust':
      return en ? 'Needs Adjustment' : '需要调整'
    case 'confirm':
      return en ? 'Confirm' : '待确认'
    case 'build':
      return en ? 'Missing Gear' : '还缺装备'
    case null:
      return en ? 'Needs Build' : '待配装'
  }
}
