import type { ReactNode } from 'react'
import { useI18n, type MessageKey } from '../../../i18n'
import type { AssetGoldenProps, AssetTab } from './types'

const tabs: Array<[AssetTab, MessageKey]> = [
  ['account', 'assets.tabs.account'],
  ['agents', 'assets.tabs.agents'],
  ['wengines', 'assets.tabs.wengines'],
  ['bangboos', 'assets.tabs.bangboos'],
  ['discs', 'assets.tabs.discs'],
]

export function Shell({
  props,
  activeTab,
  onTab,
  message,
  children,
}: {
  props: AssetGoldenProps
  activeTab: AssetTab
  onTab: (tab: AssetTab) => void
  message?: string
  children: ReactNode
}) {
  const { t } = useI18n()
  const hasAccount = props.accountId !== 'no-account'
  const ownedAgents = props.roster.agents.filter((agent) => agent.owned)
  // Count catalog identities in use, not catalog entries as owned copies.
  const usedEngines = new Set(ownedAgents.map((agent) => agent.wEngineDetails?.id).filter(Boolean))
  const counts = {
    agents: hasAccount
      ? t('assets.tabs.count.agentsWithOwned', {
          owned: ownedAgents.length,
          total: props.catalog.agents.length,
        })
      : t('assets.tabs.count.agentsCatalogOnly', { total: props.catalog.agents.length }),
    wengines: hasAccount
      ? t('assets.tabs.count.wenginesWithUsed', {
          used: usedEngines.size,
          total: props.catalog.wengines.length,
        })
      : t('assets.tabs.count.wenginesCatalogOnly', { total: props.catalog.wengines.length }),
    bangboos: t('assets.tabs.count.bangboos', { total: props.catalog.bangboos.length }),
    discs: hasAccount
      ? t('assets.tabs.count.discsRecorded', { total: props.discCount ?? props.discs.length })
      : t('assets.tabs.count.discsNoAccount'),
  }
  return (
    <div className="r6-golden r6-golden--content-only">
      <nav className="asset-tabs" aria-label={t('assets.tabs.aria')}>
        {tabs.map(([id, labelKey]) => (
          <button
            key={id}
            type="button"
            className={activeTab === id ? 'active' : ''}
            aria-current={activeTab === id ? 'page' : undefined}
            disabled={props.accountId === 'no-account' && id === 'discs'}
            onClick={() => onTab(id)}
          >
            <span className="tab-label">{t(labelKey)}</span>
            {id !== 'account' && <span>{counts[id]}</span>}
          </button>
        ))}
      </nav>
      {message && (
        <p className="r6-message" role="status">
          {message}
        </p>
      )}
      <section className="workspace" aria-live="polite">
        {children}
      </section>
    </div>
  )
}
