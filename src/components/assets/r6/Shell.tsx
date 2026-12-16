import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useI18n, type MessageKey } from '../../../i18n'
import { useSlidingIndicator } from '../../../motion/useSlidingIndicator'
import type { AssetGoldenProps, AssetTab } from './types'

const tabs: Array<[AssetTab, MessageKey]> = [
  ['account', 'assets.tabs.account'],
  ['agents', 'assets.tabs.agents'],
  ['wengines', 'assets.tabs.wengines'],
  ['bangboos', 'assets.tabs.bangboos'],
  ['discs', 'assets.tabs.discs'],
]

// Browse categories without committing a route change until Enter or Space.
function focusCategory(event: KeyboardEvent<HTMLElement>) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled'),
  )
  const index = buttons.findIndex((button) => button === event.target)
  if (index < 0) return
  const next = {
    Home: 0,
    End: buttons.length - 1,
    ArrowRight: (index + 1) % buttons.length,
    ArrowLeft: (index + buttons.length - 1) % buttons.length,
  }[event.key]
  if (next === undefined) return
  event.preventDefault()
  buttons[next]?.focus()
}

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
  const { locale, t } = useI18n()
  const tabsRef = useRef<HTMLElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  useSlidingIndicator({
    containerRef: tabsRef,
    indicatorRef,
    activeSelector: 'button.active',
    activeKey: `${locale}:${activeTab}`,
    axis: 'both',
  })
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
      <nav
        ref={tabsRef}
        className="asset-tabs"
        aria-label={t('assets.tabs.aria')}
        onKeyDown={focusCategory}
      >
        <span ref={indicatorRef} className="asset-tabs__indicator" aria-hidden="true" />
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
