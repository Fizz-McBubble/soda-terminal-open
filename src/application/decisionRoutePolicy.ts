function needsLivePlan(search:string) {
  const query=new URLSearchParams(search)
  return query.get('review')==='1' || query.get('edit')==='1'
}

/** Start the expensive account decision only where the visible route consumes it. */
export function shouldAutoCalculateAccountDecision(
  pathname: string,
  search: string,
  mode: 'local' | 'remote',
  personalFactsAvailable = false,
  personalSessionAvailable = false,
): boolean {
  const path = pathname.replace(/\/+$/, '') || '/'
  // Local Home reads account facts and links to BOX. TeamPicker starts the
  // complete decision only when the player asks for it.
  if (path === '/') return mode === 'remote'
  if (path === '/warehouse/discs') return true
  if (path === '/development' || /^\/development\/[^/]+$/.test(path))
    return mode !== 'local' || !personalFactsAvailable
  if (/^\/development\/[^/]+\/loadouts$/.test(path))
    return mode !== 'local' || !personalSessionAvailable
  if (path.startsWith('/development/')) return true
  if (path.startsWith('/loadouts/plans/'))
    return mode === 'local' && needsLivePlan(search)
  // TeamPicker owns both the normal BOX action and an explicit URL rematch.
  // An eager provider run here is duplicated by the exact rematch refresh.
  if (path === '/loadouts/team') return false
  if (path.startsWith('/loadouts/team/'))
    return path !== '/loadouts/team/result' && path !== '/loadouts/team/portfolio'
  return false
}

export function shouldAutoCalculatePlayerDecisionWorld({
  pathname,
  search,
  mode,
  onlineMode,
  onlineAllowed,
  personalFactsAvailable = false,
  personalSessionAvailable = false,
}: {
  pathname: string
  search: string
  mode: 'local' | 'remote'
  onlineMode: boolean
  onlineAllowed: boolean
  personalFactsAvailable?: boolean
  personalSessionAvailable?: boolean
}) {
  const isScannerRoute = pathname.replace(/\/+$/, '').toLowerCase() === '/system/scanner'
  return (
    !isScannerRoute &&
    (!onlineMode || onlineAllowed) &&
    shouldAutoCalculateAccountDecision(
      pathname,
      search,
      mode,
      personalFactsAvailable,
      personalSessionAvailable,
    )
  )
}

// Account export and restore preflight read the full database independently on demand.
export function usesAssetRosterSummary(tab?: string) {
  return tab === 'account' || tab === 'agents' || tab === 'wengines' || tab === 'bangboos'
}

export function playerDecisionInputObservation(
  pathname: string,
  mode: 'local' | 'remote' = 'local',
  personalFactsAvailable = false,
  personalSessionAvailable = false,
  search = '',
) {
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/'
  if (path === '/assets' || usesAssetRosterSummary(/^\/assets\/([^/]+)$/.exec(path)?.[1])) return 'disabled' as const
  if (
    mode === 'local' &&
    personalFactsAvailable &&
    (path === '/development' || /^\/development\/[^/]+$/.test(path))
  )
    return false
  if (mode === 'local' && personalSessionAvailable && /^\/development\/[^/]+\/loadouts$/.test(path))
    return false
  if (mode === 'local' && path.startsWith('/loadouts/plans/'))
    return needsLivePlan(search)
  return path !== '/system/scanner' && path !== '/system/help'
}
