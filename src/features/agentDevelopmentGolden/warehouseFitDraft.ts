import { preferenceKey } from '../../accounts/discPreference'
import type {
  CustomMainStats,
  DiscSetSelection,
  SecondarySetIds,
  PanelMinimum,
} from '../../accounts/developmentComparisonParametersSchema'

export type FitDraft = {
  idleOnly: boolean
  sets?: DiscSetSelection
  secondarySetIds?: SecondarySetIds
  mainStats?: CustomMainStats
  panelMinimum?: PanelMinimum
}
export function fitDraft(
  idleOnly = false,
  sets?: DiscSetSelection,
  secondarySetIds?: SecondarySetIds,
  mainStats?: CustomMainStats,
  panelMinimum?: PanelMinimum,
): FitDraft {
  return { idleOnly, sets, secondarySetIds, mainStats, panelMinimum }
}
export function fitChanged(fit: FitDraft, original: FitDraft) {
  return (
    fit.idleOnly !== original.idleOnly ||
    fit.panelMinimum?.stat !== original.panelMinimum?.stat ||
    fit.panelMinimum?.value !== original.panelMinimum?.value ||
    preferenceKey(fit) !== preferenceKey(original)
  )
}
