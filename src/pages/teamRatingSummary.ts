import { getAppLocale } from '../i18n/locale'

export function teamRatingSummary(ratingBand: string | null | undefined) {
  const isEn = getAppLocale() === 'en'
  return !ratingBand || ratingBand === 'Experimental'
    ? isEn
      ? 'Team strength unavailable'
      : '暂时无法判断这队的强弱'
    : isEn
      ? `Tier ${ratingBand}`
      : `评级 ${ratingBand}`
}
