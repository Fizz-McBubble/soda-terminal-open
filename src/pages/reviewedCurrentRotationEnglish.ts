import { canonicalJson, sha256 } from '../application/contentHash'
import reviewedEnglish from '../gameDataPacks/data/reviewed-rotation-english.3.4.json'
import { reviewedSunbringerRotationEnglish } from './reviewedSunbringerRotationEnglish'
import type { TeamRotationSummarySource } from './teamRotationSummaryPresentation'

type ReviewedRotation = Readonly<TeamRotationSummarySource['rows'][number]>
type EnglishRotation = Pick<
  ReviewedRotation,
  'condition' | 'opening' | 'handoff' | 'loop' | 'burst'
>
type TranslationEntry = Readonly<
  { sourceSha256: string } & (
    | { translation: EnglishRotation }
    | { reuseReviewedSunbringer: boolean }
  )
>

const translations: Readonly<Partial<Record<string, TranslationEntry>>> = reviewedEnglish.rows
const matchedRows = new WeakMap<ReviewedRotation, EnglishRotation>()

/**
 * Only use text reviewed against this exact row. The digest covers the rotation
 * text, evidence, guide sources, and deployment order.
 */
export function reviewedCurrentRotationEnglish(row: ReviewedRotation): EnglishRotation | undefined {
  const matched = matchedRows.get(row)
  if (matched) return matched

  const entry = translations[row.playId]
  if (!entry || entry.sourceSha256 !== sha256(canonicalJson(row))) return undefined
  if ('translation' in entry) {
    matchedRows.set(row, entry.translation)
    return entry.translation
  }

  const previous = reviewedSunbringerRotationEnglish[row.playId]
  if (
    !entry.reuseReviewedSunbringer ||
    !previous ||
    previous.axisSha256 !== row.evidence?.axisSha256
  ) {
    return undefined
  }

  const { condition, opening, handoff, loop, burst } = previous
  const translation = { condition, opening, handoff, loop, burst }
  matchedRows.set(row, translation)
  return translation
}
