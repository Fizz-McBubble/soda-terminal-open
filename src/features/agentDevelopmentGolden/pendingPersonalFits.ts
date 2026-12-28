import type { GoldenWorkbenchData } from './types'
import type { FitDraft } from './warehouseFitDraft'

// Applied edits only. Never persist a filter to account data or share it with a
// different plan. A successful solve supplies its own recorded preferences.
export const pendingFits = new Map<string, FitDraft>()
export function draftKey(subject: GoldenWorkbenchData, saved = subject.mode === 'saved') {
  if (!subject.panelScopeKey || (saved && !subject.savedPlanId)) return
  return JSON.stringify([
    subject.panelScopeKey,
    subject.agentId,
    saved ? subject.savedPlanId : null,
  ])
}

export function carryPersonalFit(subject: GoldenWorkbenchData) {
  const source = draftKey(subject)
  const current = draftKey(subject, false)
  if (!source || !current) return
  const fit = pendingFits.get(source) ?? subject.warehouseFit
  if (fit) pendingFits.set(current, fit)
}
