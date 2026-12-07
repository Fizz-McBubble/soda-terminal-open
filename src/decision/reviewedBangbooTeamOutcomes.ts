import reviews from '../gameDataPacks/data/reviewed-team-bangboo-comparisons.3.4.json'
import scores from '../gameDataPacks/generated/graduated-team-scores.v1.json'
import { getCurrentAgentNumericContract } from '../calculation/currentAgentNumericContracts'
import type { BangbooUtilityPurpose } from '../calculation/currentBangbooUtilityProjectionTypes'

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

const ANOMALY_TIMING_SENSITIVE_BANGBOO_IDS = new Set<string>([
  'bangboo-ariel',
  'bangboo-ultra-jake',
  'bangboo-robin',
  'bangboo-rocketboo',
  'bangboo-resonaboo',
  'bangboo-devilboo',
  'bangboo-plugboo',
  'bangboo-bangvolver',
  'bangboo-sharkboo',
  'bangboo-luckyboo',
  'bangboo-cryboo',
  'bangboo-electroboo',
  'bangboo-penguinboo',
])

const STABLE_DIFFUSION_ELIGIBLE_MAX_SPAN = 8.0

type ArchetypeSpread = {
  sampleTeams: number
  minDelta: number
  maxDelta: number
}

const spreadByBangbooStar = new Map<string, ArchetypeSpread>()
const spreadByBangboo = new Map<string, ArchetypeSpread>()
{
  const byStar = new Map<string, number[]>()
  const byId = new Map<string, number[]>()
  for (const review of current.values()) {
    for (const option of review.options) {
      const starKey = `${option.bangbooId}|${option.stars}`
      const vals = option.fields.flatMap((field) => [field.min, field.max])
      const sArr = byStar.get(starKey) ?? []
      sArr.push(...vals)
      byStar.set(starKey, sArr)
      const iArr = byId.get(option.bangbooId) ?? []
      iArr.push(...vals)
      byId.set(option.bangbooId, iArr)
    }
  }
  for (const [key, vals] of byStar) {
    spreadByBangbooStar.set(key, {
      sampleTeams: Math.round(vals.length / 4),
      minDelta: Math.min(...vals),
      maxDelta: Math.max(...vals),
    })
  }
  for (const [key, vals] of byId) {
    spreadByBangboo.set(key, {
      sampleTeams: Math.round(vals.length / 4),
      minDelta: Math.min(...vals),
      maxDelta: Math.max(...vals),
    })
  }
}

export type BangbooTeamEvidenceLayer =
  | {
      kind: 'exact'
      primary: Outcome
      recommended: Outcome | null
    }
  | {
      kind: 'typical_diffusion'
      source: 'same_bangboo_archetype'
      stars: number
      sampleTeams: number
      minDelta: number
      maxDelta: number
      primaryPurpose?: BangbooUtilityPurpose
    }
  | {
      kind: 'typical_diffusion'
      source: 'purpose_archetype'
      primaryPurpose: BangbooUtilityPurpose
    }
  | {
      kind: 'anomaly_timing_boundary'
      sampleTeams: number
      minDelta: number | null
      maxDelta: number | null
    }
  | { kind: 'none' }

/**
 * Three-tier Bangboo evidence boundary:
 * 1. Exact team dual-field comparison (per-team verified simulation, eligible for ranking).
 * 2. Typical-team diffusion (stable non-anomaly Bangboos only; display reference, never overrides ranking).
 * 3. Anomaly-timing boundary (refuses blind percentage diffusion on anomaly-sensitive Bangboos).
 */
export function resolveBangbooTeamEvidenceLayer(input: {
  memberIds: readonly string[] | undefined
  bangbooId: string
  stars: number
  activationStatus?: 'active' | 'inactive' | 'unknown'
  primaryPurpose?: BangbooUtilityPurpose
}): BangbooTeamEvidenceLayer {
  const { memberIds, bangbooId, stars, activationStatus, primaryPurpose } = input
  if (!memberIds?.length) return { kind: 'none' }

  const exact = reviewedBangbooTeamOutcomes(memberIds, bangbooId, stars)
  if (exact.primary) {
    return { kind: 'exact', primary: exact.primary, recommended: exact.recommended }
  }

  if (activationStatus !== 'active') return { kind: 'none' }

  const hasAnomalyMember = memberIds.some(
    (id) => getCurrentAgentNumericContract(id)?.identity.specialty === 'anomaly',
  )
  const isAnomalyVolatile =
    primaryPurpose === 'anomaly' ||
    (ANOMALY_TIMING_SENSITIVE_BANGBOO_IDS.has(bangbooId) && hasAnomalyMember)

  if (isAnomalyVolatile) {
    const spread =
      spreadByBangbooStar.get(`${bangbooId}|${stars}`) ?? spreadByBangboo.get(bangbooId)
    return {
      kind: 'anomaly_timing_boundary',
      sampleTeams: spread?.sampleTeams ?? 0,
      minDelta: spread ? spread.minDelta : null,
      maxDelta: spread ? spread.maxDelta : null,
    }
  }

  const starSpread = spreadByBangbooStar.get(`${bangbooId}|${stars}`)
  if (
    starSpread &&
    starSpread.sampleTeams >= 2 &&
    starSpread.maxDelta - starSpread.minDelta <= STABLE_DIFFUSION_ELIGIBLE_MAX_SPAN
  ) {
    return {
      kind: 'typical_diffusion',
      source: 'same_bangboo_archetype',
      stars,
      sampleTeams: starSpread.sampleTeams,
      minDelta: starSpread.minDelta,
      maxDelta: starSpread.maxDelta,
      primaryPurpose,
    }
  }

  if (primaryPurpose) {
    return {
      kind: 'typical_diffusion',
      source: 'purpose_archetype',
      primaryPurpose,
    }
  }

  return { kind: 'none' }
}
