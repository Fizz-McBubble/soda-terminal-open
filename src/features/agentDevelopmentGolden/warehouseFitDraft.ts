import type { DiscSetSelection } from '../../accounts/developmentComparisonParametersSchema'

export type FitDraft = { idleOnly: boolean; sets?: DiscSetSelection }
export function fitDraft(idleOnly = false, sets?: DiscSetSelection): FitDraft {
  return { idleOnly, sets }
}
export function fitChanged(fit: FitDraft, original: FitDraft) {
  return fit.idleOnly !== original.idleOnly || fit.sets?.join('|') !== original.sets?.join('|')
}
