import {
  referenceRatingBands,
  teamReferenceIntervalSchema,
  type GenericReferenceInterval,
} from '../decision/teamReferenceInterval'
import { graduatedTeamRatingBands } from '../decision/graduatedTeamRatingBands'
import { getAppLocale } from '../i18n'

/** One player-facing label for a concrete trio, regardless of its evidence route. */
export function formatGraduatedTeamScore(
  value: import('../decision/graduatedTeamScoreIndex').GraduatedTeamScore,
) {
  const en = getAppLocale() === 'en'
  if (value.unconfirmedBuildAgentIds) {
    return graduatedTeamRatingBands.some((band) => band === value.band)
      ? en
        ? `Tier ${value.band}`
        : `评级 ${value.band}`
      : en
        ? 'Unrated'
        : '暂无评级'
  }
  return en ? `Tier ${value.band} · ${value.score} pts` : `评级 ${value.band} · ${value.score} 分`
}

export function formatTeamRating(
  band: string,
  referenceScore?: number | null,
  referenceInterval?: GenericReferenceInterval | null,
) {
  const en = getAppLocale() === 'en'
  // The retained numeric field is a legacy band anchor, not a second estimate.
  // Old saved/exported values remain readable without implying extra precision.
  void referenceScore
  if (!referenceRatingBands.some((value) => value === band)) return en ? 'Unrated' : '暂无评级'
  if (referenceInterval != null) {
    const interval = teamReferenceIntervalSchema.safeParse(referenceInterval)
    if (!interval.success || interval.data.lower !== band) return en ? 'Unrated' : '暂无评级'
    const { lower, upper } = interval.data
    return en
      ? `Tier ${lower === upper ? lower : `${lower}–${upper}`}`
      : `评级 ${lower === upper ? lower : `${lower}～${upper}`}`
  }
  return en ? `Tier ${band}` : `评级 ${band}`
}

/**
 * The BOX page answers whether a team is worth building under the shared
 * generic reference conditions. Scenario-specific standings are compared in
 * their own mode and cycle, after the player selects that context.
 */
export const genericTeamRatingScopeCopy = Object.freeze({
  title: '泛用体系评级参考',
  listDescription: '推荐按当前搭配的评级排列。同一毕业标准下，同档也有先后。仅有参考档位的队伍，',
})
