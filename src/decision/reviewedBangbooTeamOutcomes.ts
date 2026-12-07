import reviews from '../gameDataPacks/data/reviewed-team-bangboo-comparisons.3.4.json'
import scores from '../gameDataPacks/generated/graduated-team-scores.v1.json'
import { getCurrentAgentNumericContract } from '../calculation/currentAgentNumericContracts'
import { projectBangbooFixedUtilityCapacity } from '../calculation/currentBangbooFixedUtilityCapacity'
import { definitionsByGameId } from '../calculation/currentBangbooMechanicDefinitions'
import { getCurrentBangbooNumericData } from '../gameDataPacks/currentBangbooNumericCatalog'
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

const ACTIVE_SYNERGY_NOTE_BY_ID: Readonly<Record<string, string>> = {
  'bangboo-sleepwalkerboo': '已计入挽昼专属独立伤害加成与主动技倍率',
  'bangboo-pom-pom': '已计入知更鸟／卡芙卡专属独立伤害加成与异常积蓄倍率',
  'bangboo-sprout': '已计入叶瞬光专属倍率加成（以太帷幕期间额外追加召唤）',
  'bangboo-ariel': '已计入蕾米埃尔专属全增益必触发与连携倍率加成',
  'bangboo-belion': '已计入云岿山阵营全招式增伤（队友施放终结技还可缩短主动技冷却）',
  'bangboo-mercury': '已计入奥波勒斯阵营协同（队友触发追加攻击可叠层提高下一次主动技伤害）',
  'bangboo-birkblick': '已计入坎卜斯黑枝阵营协同（队友强化特殊技可叠层提高失衡与满层伤害）',
  'bangboo-miss-esme': '已计入怪啖屋阵营回能与回血倍率加成',
  'bangboo-snap': '基础主动技即提供全队增伤；天琴座阵营额外附带治疗容错',
  'bangboo-robin': '已计入反舌鸟阵营动态形态（按前台职业切换强攻直伤／异常积蓄／击破失衡）',
  'bangboo-biggest-fan': '已计入妄想天使阵营全队攻击增益与异常积蓄加成',
  'bangboo-ultra-jake': '已计入罗斯凯利法阵营协同（触发漩涡或连携提供全队回能与增伤）',
  'bangboo-agent-gulliver': '已计入对空六课阵营感电增伤与异属性异常积蓄协同',
  'bangboo-red-moccus': '已计入卡吕冬之子阵营主动技增伤与击败减冷却',
  'bangboo-officer-cui': '已计入刑侦特勤组阵营主动技额外追击与连携增伤',
  'bangboo-butler': '已计入维多利亚家政阵营能量回复倍率加成',
  'bangboo-safety': '已计入白祇重工阵营基础增伤与灼烧／感电增伤',
  'bangboo-amillion': '已计入狡兔屋阵营伤害倍率加成',
  'bangboo-excaliboo': '已计入命破特性必触发与全招式伤害倍率加成',
}

/**
 * Analytical 180s team-share estimate for unmodeled direct-damage Bangboos using
 * level-60 stats and active faction/agent/specialty multipliers (~8 active + 2 chain
 * cycles vs typical 180s team damage band 28M–55M). Never overrides ranking.
 */
function estimateDirectDamageTeamSharePercent(input: {
  memberIds: readonly string[]
  bangbooId: string
  stars: number
}): { minPct: number; maxPct: number } | null {
  if (input.memberIds.length !== 3) return null
  const numeric = getCurrentBangbooNumericData(input.bangbooId)
  const definition = numeric ? definitionsByGameId[numeric.gameId] : undefined
  if (!numeric || !definition) return null
  const slice = projectBangbooFixedUtilityCapacity(
    {
      memberIds: input.memberIds,
      bangbooId: input.bangbooId,
      stars: input.stars,
      activationStatus: 'active',
    },
    'bangboo_damage',
    definition,
  )
  if (!slice || !Number.isFinite(slice.value) || slice.value <= 0) return null
  // One fixed slice is 1 active + 1 chain; over 180s (~18-24s CD) a Bangboo lands ~6–8 active-equivalents.
  const est180sDamage = slice.value * 4.5
  const minPct = Math.max(0.3, Math.min(6.0, Math.round((est180sDamage / 55_000_000) * 1000) / 10))
  const maxPct = Math.max(
    minPct + 0.3,
    Math.min(7.5, Math.round((est180sDamage / 28_000_000) * 1000) / 10),
  )
  return { minPct, maxPct }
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
      synergyNote?: string
    }
  | {
      kind: 'typical_diffusion'
      source: 'purpose_archetype'
      primaryPurpose: BangbooUtilityPurpose
      analyticalRange?: { minPct: number; maxPct: number } | null
      synergyNote?: string
    }
  | {
      kind: 'anomaly_timing_boundary'
      sampleTeams: number
      minDelta: number | null
      maxDelta: number | null
      synergyNote?: string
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

  const synergyNote = ACTIVE_SYNERGY_NOTE_BY_ID[bangbooId]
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
      synergyNote,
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
      synergyNote,
    }
  }

  if (primaryPurpose) {
    const analyticalRange =
      primaryPurpose === 'bangboo_damage'
        ? estimateDirectDamageTeamSharePercent({ memberIds, bangbooId, stars })
        : null
    return {
      kind: 'typical_diffusion',
      source: 'purpose_archetype',
      primaryPurpose,
      analyticalRange,
      synergyNote,
    }
  }

  return { kind: 'none' }
}
