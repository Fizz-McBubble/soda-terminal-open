import reviewedEnglish from '../gameDataPacks/data/reviewed-rotation-english.3.3.json'
import type { TeamRotationSummarySource } from './teamRotationSummaryPresentation'

type RotationRow = TeamRotationSummarySource['rows'][number]
type RotationText = Pick<RotationRow, 'condition' | 'opening' | 'handoff' | 'burst' | 'loop'>
type RotationField = keyof RotationText
type TranslationEntry = Readonly<{
  axisSha256: string
  policySha256: string
  fields: Partial<Record<RotationField, number>>
}>

const plays: Readonly<Partial<Record<string, TranslationEntry>>> = reviewedEnglish.plays
const phrases: Readonly<Record<RotationField, readonly (readonly string[])[]>> =
  reviewedEnglish.phrases

/** Use the translation for this play, evidence, and exact reviewed wording. */
export function reviewedInheritedRotationEnglish(row: RotationRow): RotationText | undefined {
  const entry = plays[row.playId]
  if (
    !entry ||
    !row.evidence ||
    entry.axisSha256 !== row.evidence.axisSha256 ||
    entry.policySha256 !== row.evidence.policySha256
  ) {
    return undefined
  }

  const readField = (field: RotationField) => {
    const index = entry.fields[field]
    if (index === undefined) return undefined
    const phrase = phrases[field][index]
    return phrase?.[0] === row[field] ? phrase?.[1] : undefined
  }
  const opening = readField('opening')
  const burst = readField('burst')
  const loop = readField('loop')
  const handoff = readField('handoff')
  const condition = readField('condition')
  if (
    !opening ||
    !burst ||
    !loop ||
    ((entry.fields.handoff !== undefined || row.handoff !== undefined) && !handoff) ||
    ((entry.fields.condition !== undefined || row.condition !== undefined) && !condition)
  ) {
    return undefined
  }
  return {
    opening,
    burst,
    loop,
    ...(handoff ? { handoff } : {}),
    ...(condition ? { condition } : {}),
  }
}
