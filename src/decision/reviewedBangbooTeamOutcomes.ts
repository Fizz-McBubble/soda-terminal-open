import reviews from '../gameDataPacks/data/reviewed-team-bangboo-comparisons.3.4.json'
import scores from '../gameDataPacks/generated/graduated-team-scores.v1.json'

type Review = (typeof reviews.entries)[number]
type Comparison = Pick<Review, 'fitBoundary' | 'options'>
type ReviewWithAlternative = Comparison &
  Pick<Review, 'members' | 'playId' | 'evidence'> & {
    recommendedAxis?: Comparison
  }

const defaultPlayByTeam = new Map(
  (scores.defaultPlays ?? []).map((row) => [row.members, row.playId]),
)
const scoreByPlay = new Map(scores.rows.map((row) => [row.playId, row]))
const current = new Map(
  reviews.entries
    .filter(
      (entry) =>
        scores.gameVersion === reviews.gameVersion &&
        defaultPlayByTeam.get(entry.members) === entry.playId &&
        scoreByPlay.get(entry.playId)?.evidence === entry.evidence,
    )
    .map((entry) => [entry.members, entry]),
)

function findOutcome(review: Comparison | undefined, bangbooId: string, stars: number) {
  const option = review?.options.find((row) => row.bangbooId === bangbooId && row.stars === stars)
  return review && option ? { ...option, fitBoundary: review.fitBoundary } : null
}

export function reviewedBangbooTeamOutcomes(
  memberIds: readonly string[],
  bangbooId: string,
  stars: number,
) {
  const review: ReviewWithAlternative | undefined = current.get([...memberIds].sort().join('|'))
  const primary = findOutcome(review, bangbooId, stars)
  const recommended = findOutcome(review?.recommendedAxis, bangbooId, stars)
  return { primary, recommended }
}

export function reviewedBangbooTeamOutcome(
  memberIds: readonly string[],
  bangbooId: string,
  stars: number,
) {
  return reviewedBangbooTeamOutcomes(memberIds, bangbooId, stars).primary
}

type RankedOption = { bangbooId: string; defaultStars: number; activationStatus: string }
type Outcome = NonNullable<ReturnType<typeof reviewedBangbooTeamOutcome>>

function exceedsInBothFields(left: Outcome, right: Outcome) {
  return (
    left.fields.length === 2 &&
    left.fields.every((field) => {
      const matched = right.fields.find(({ def }) => def === field.def)
      return matched !== undefined && field.min > matched.max
    })
  )
}

/** Preserve the shortlist and unmeasured positions. Only matched, separated ranges reorder known results. */
export function rankBangbooByReviewedTeamOutcome<T extends RankedOption>(
  memberIds: readonly string[],
  choices: T[],
) {
  const measured = choices.flatMap((option) => {
    if (option.activationStatus !== 'active') return []
    const { primary, recommended } = reviewedBangbooTeamOutcomes(
      memberIds,
      option.bangbooId,
      option.defaultStars,
    )
    return primary ? [{ option, primary, recommended }] : []
  })
  if (measured.length < 2) return choices
  const ids = new Set(measured.map(({ option }) => option.bangbooId))
  return choices.map((option) => {
    if (!ids.has(option.bangbooId)) return option
    const index = measured.findIndex(
      (choice) =>
        !measured.some((other) =>
          choice.recommended && other.recommended
            ? exceedsInBothFields(other.recommended, choice.recommended)
            : !choice.recommended &&
              !other.recommended &&
              exceedsInBothFields(other.primary, choice.primary),
        ),
    )
    const [next] = measured.splice(index, 1)
    return next!.option
  })
}
