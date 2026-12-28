import { useState } from 'react'
import { AccountWorkspace } from './Account'
import { CatalogWorkspace } from './CatalogWorkspace'
import { Shell } from './Shell'
import type { AssetGoldenProps, AssetTab } from './types'

export function AssetMaintenanceGolden({
  routeTab,
  ...props
}: AssetGoldenProps & { routeTab?: AssetTab }) {
  const initialTab = routeTab ?? props.initialTab
  const [navigation, setNavigation] = useState({
    tab: initialTab ?? 'account',
    initialTab,
    accountId: props.accountId,
  })
  if (navigation.initialTab !== initialTab || navigation.accountId !== props.accountId) {
    setNavigation({
      tab: initialTab ?? 'account',
      initialTab,
      accountId: props.accountId,
    })
  }
  // Routed tabs commit their controls and contents together. Standalone workspaces own their tab.
  const tab = routeTab ?? navigation.tab
  const navigate = (next: AssetTab) => {
    // Compare against the pending intent so A → B → A can reverse before B commits.
    if (next === navigation.tab) return
    setNavigation((current) => ({ ...current, tab: next }))
    props.onNavigate(next)
  }
  return (
    <Shell props={props} activeTab={tab} onTab={navigate} message={props.message}>
      {tab === 'account' ? (
        <AccountWorkspace key={props.accountId} props={props} />
      ) : (
        <CatalogWorkspace key={`${props.accountId}:${tab}`} props={props} kind={tab} />
      )}
    </Shell>
  )
}
