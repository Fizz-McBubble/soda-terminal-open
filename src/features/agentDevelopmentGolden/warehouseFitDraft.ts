import { preferenceKey } from '../../accounts/discPreference'
import type {
  CustomMainStats,
  DiscSetSelection,
  SecondarySetIds,
} from '../../accounts/developmentComparisonParametersSchema'

export type FitDraft = {
  idleOnly: boolean
  sets?: DiscSetSelection
  secondarySetIds?: SecondarySetIds
  mainStats?: CustomMainStats
}
export function fitDraft(
  idleOnly = false,
  sets?: DiscSetSelection,
  secondarySetIds?: SecondarySetIds,
  mainStats?: CustomMainStats,
): FitDraft {
  return { idleOnly, sets, secondarySetIds, mainStats }
}
export function fitChanged(fit: FitDraft, original: FitDraft) {
  return fit.idleOnly !== original.idleOnly || preferenceKey(fit) !== preferenceKey(original)
}
