import { useBrowsePosition } from './useBrowsePosition'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { Archive, Menu, ShieldCheck, Users, X } from 'lucide-react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { BackNavigation } from './BackNavigation'
import {
  getActiveAccount,
  getAccountRoster,
  getAccountSelectionDiagnostic,
} from '../accounts/repository'
import { database } from '../db/databaseCore'
import { useAppHealth } from '../appHealthContext'
import { syncDocumentLocale, useAppLocale } from '../i18n'
import { syncUrlLocaleParam } from '../i18n/locale'
import {
  getRouteMeta,
  isPrimaryNavigationCurrent,
  mobileNavigation,
  navigationGroups,
} from '../navigation'
import { useUiStore } from '../store/useUiStore'
import { applyRouteStyleScope, getRouteStyleScope } from '../styles/routeStyles'
import { preloadPlayerRoute } from '../routes/preloadPlayerRoute'
import { SodaMark } from './SodaMark'
import { F5VisualShell } from './F5VisualShell'
import { F5AccountSummaryProvider } from './f5AccountSummaryContext'
import { OnlineCalculationConsent } from './OnlineCalculationConsent'
import { ensureOfficialCatalogInstalled } from '../assets/visualAssetInstallCoordinator'
import { prioritizeAccountVisualAssets } from '../assets/visualAssetDownloadOrder'
import { getVisualAsset, officialCatalogAssets } from '../assets/visualAssets'
import { readEntryState } from '../application/entryReadState'

export function AppShell({
  navigationPending = false,
  pendingPath,
  onAllowOnlineCalculation,
  children,
}: {
  navigationPending?: boolean
  pendingPath?: string
  onAllowOnlineCalculation?: () => void
  children?: ReactNode
}) {
  const [appSessionId] = useState(() => crypto.randomUUID())
  const location = useLocation()
  const { currentVersion, dataStatus, databaseStatus, retryDatabaseInitialization } = useAppHealth()
  const { sidebarOpen, toggleSidebar, closeSidebar } = useUiStore()
  const locale = useAppLocale()
  const isEn = locale === 'en'
  const routeMeta = getRouteMeta(location.pathname, locale)
  const effectiveNavPath = navigationPending && pendingPath ? pendingPath : location.pathname
  const navRouteMeta = getRouteMeta(effectiveNavPath, locale)
  useEffect(() => {
    syncDocumentLocale(locale)
    if (locale === 'en') syncUrlLocaleParam('en')
    document.title =
      isEn && location.pathname === '/'
        ? 'Zenless Zone Zero Team and Drive Disc Planner | Soda Terminal'
        : routeMeta.title + ' · Soda Terminal'
  }, [locale, routeMeta.title, isEn, location.pathname])
  const [accountReadRevision, setAccountReadRevision] = useState(0)
  const accountRead = useLiveQuery(
    async () =>
      databaseStatus === 'ready'
        ? readEntryState(
            () =>
              database.transaction(
                'r',
                [
                  database.settings,
                  database.accounts,
                  database.accountDriveDiscs,
                  database.accountRosters,
                ],
                async () => {
                  const [account, accountDiagnostic] = await Promise.all([
                    getActiveAccount(),
                    getAccountSelectionDiagnostic(),
                  ])
                  if (!account)
                    return {
                      accountId: null,
                      name: '',
                      discCount: 0,
                      agentCount: 0,
                      hasAccount: false,
                      accountDiagnostic,
                      catalogPriority: [],
                    }
                  const [discCount, roster] = await Promise.all([
                    database.accountDriveDiscs.where('accountId').equals(account.id).count(),
                    getAccountRoster(account.id),
                  ])
                  const ownedAgents = roster.agents.filter((agent) => agent.owned)
                  const catalogPriority = [
                    ...ownedAgents.map(({ agentId }) => getVisualAsset('agent', agentId)),
                    ...roster.bangboos
                      .filter(({ owned }) => owned)
                      .map(({ bangbooId }) => getVisualAsset('bangboo', bangbooId)),
                    ...(roster.wEngines ?? []).map(({ engineId }) =>
                      getVisualAsset('wengine', engineId),
                    ),
                    ...(discCount > 0
                      ? officialCatalogAssets.filter(
                          ({ entityType }) => entityType === 'drive_disc_set',
                        )
                      : []),
                  ].flatMap((asset) => (asset?.remoteUrl ? [asset.remoteUrl] : []))
                  return {
                    accountId: account.id,
                    name: account.displayName,
                    discCount,
                    agentCount: ownedAgents.length,
                    hasAccount: true,
                    accountDiagnostic,
                    catalogPriority,
                  }
                },
              ),
            '暂时无法读取本地账户，原资料保留。',
          )
        : undefined,
    [databaseStatus, accountReadRevision],
  )
  const accountSummary = accountRead?.status === 'ready' ? accountRead.data : undefined
  const catalogPriority = accountSummary?.catalogPriority
  useEffect(() => {
    prioritizeAccountVisualAssets(catalogPriority ?? [])
    return () => prioritizeAccountVisualAssets([])
  }, [catalogPriority])
  const accountStatus: 'loading' | 'ready' | 'error' =
    databaseStatus === 'error' || accountRead?.status === 'error'
      ? 'error'
      : databaseStatus !== 'ready' || accountSummary === undefined
        ? 'loading'
        : 'ready'
  const accountHydrating = accountStatus === 'loading'
  const systemReady =
    dataStatus === 'ready' && databaseStatus === 'ready' && accountStatus !== 'error'
  const systemFailed = dataStatus === 'error' || accountStatus === 'error'
  const isF5Slice = getRouteStyleScope(location.pathname) === 'f5'
  const showOnlineCalculationCard =
    Boolean(onAllowOnlineCalculation) &&
    accountSummary?.hasAccount === true &&
    /^\/(?:development|loadouts|warehouse|optimizer|workbench)(?:\/|$)/.test(location.pathname)
  const statusLabel = systemFailed
    ? '运行环境初始化异常'
    : systemReady
      ? '运行环境已就绪'
      : '运行环境正在初始化'
  const localScopeProgress = accountSummary?.hasAccount
    ? Math.round(
        ([true, accountSummary.agentCount > 0, accountSummary.discCount > 0].filter(Boolean)
          .length /
          3) *
          100,
      )
    : 0
  const isPrimaryCurrent = useCallback(
    (path: string) => isPrimaryNavigationCurrent(path, effectiveNavPath),
    [effectiveNavPath],
  )
  const f5AccountSummary = useMemo(
    () => ({
      hydrating: accountHydrating,
      status: accountStatus,
      appSessionId,
      accountId: accountSummary?.accountId ?? null,
      name: accountSummary?.name ?? '',
      agentCount: accountSummary?.agentCount ?? 0,
      discCount: accountSummary?.discCount ?? 0,
      hasAccount: accountSummary?.hasAccount ?? false,
    }),
    [
      accountHydrating,
      accountStatus,
      appSessionId,
      accountSummary?.accountId,
      accountSummary?.name,
      accountSummary?.agentCount,
      accountSummary?.discCount,
      accountSummary?.hasAccount,
    ],
  )

  useEffect(() => {
    const loadImages = () => {
      // Images enhance every route; a cache or network failure must not gate the app.
      void ensureOfficialCatalogInstalled().catch(() => undefined)
    }
    loadImages()
    window.addEventListener('online', loadImages)
    return () => window.removeEventListener('online', loadImages)
  }, [])

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('soda-f5-scrollbarless', isF5Slice)
    document.body.classList.toggle('soda-f5-scrollbarless', isF5Slice)
    return () => {
      document.documentElement.classList.remove('soda-f5-scrollbarless')
      document.body.classList.remove('soda-f5-scrollbarless')
    }
  }, [isF5Slice])

  useBrowsePosition(location, isF5Slice, accountSummary?.accountId)

  useInsertionEffect(() => {
    applyRouteStyleScope(location.pathname)
  }, [location.pathname])

  useEffect(() => {
    if (location.state?.preserveWorkbenchPosition) return
    const main = document.querySelector('main')
    if (!main) return
    const initialFocus = document.activeElement
    const observer = new MutationObserver(focusHeading)
    function focusHeading() {
      const heading = main?.querySelector<HTMLElement>('h1')
      if (!heading || heading.closest('[data-route-content-loading]')) return
      // Once the destination is ready, inventory changes no longer need a focus check.
      observer.disconnect()
      if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')) return
      const activeElement = document.activeElement
      const focusWasLost =
        activeElement === document.body ||
        activeElement === document.documentElement ||
        !activeElement?.isConnected
      // Focus the real page after hydration, never a temporary heading. Keep a chosen
      // in-page control (including the asset navigation) or a newly focused rail item.
      if (!focusWasLost && (activeElement !== initialFocus || activeElement?.closest('main')))
        return
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
    const frame = window.requestAnimationFrame(() => {
      observer.observe(main, { childList: true, subtree: true })
      focusHeading()
    })
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [location.pathname, location.search, location.state?.preserveWorkbenchPosition])

  if (isF5Slice) {
    return (
      <F5AccountSummaryProvider value={f5AccountSummary}>
        <F5VisualShell
          navigationPending={navigationPending}
          currentPath={location.pathname}
          currentTitle={navRouteMeta.title}
          currentVersion={currentVersion.gameVersion}
          account={f5AccountSummary}
          systemStatus={systemFailed ? 'error' : systemReady ? 'ready' : 'loading'}
          sidebarOpen={sidebarOpen}
          closeSidebar={closeSidebar}
          toggleSidebar={toggleSidebar}
          isPrimaryCurrent={isPrimaryCurrent}
        >
          {databaseStatus === 'error' ? (
            <section className="database-error-banner" role="alert">
              <strong>
                {isEn ? 'Could not safely open local data' : '本地档案库未能安全打开'}
              </strong>
              <span>
                {isEn ? 'Database setup or migration failed.' : '数据库初始化或迁移失败。'}
              </span>
              <p>
                {isEn
                  ? 'Your inventory will be preserved. Keep this browser’s data and retry or contact support for recovery.'
                  : '现有数据不会被当作空仓库覆盖。请保留当前浏览器数据并重试，必要时联系支持恢复。'}
              </p>
              {retryDatabaseInitialization && (
                <button type="button" onClick={retryDatabaseInitialization}>
                  {isEn ? 'Retry' : '重试读取'}
                </button>
              )}
            </section>
          ) : null}
          {databaseStatus === 'ready' && accountRead?.status === 'error' && (
            <section className="database-error-banner" role="alert">
              <strong>
                {isEn
                  ? 'Could not read local accounts. Your data is unchanged.'
                  : accountRead.message}
              </strong>
              <button type="button" onClick={() => setAccountReadRevision((value) => value + 1)}>
                {isEn ? 'Retry' : '重试读取'}
              </button>
              <Link to="/assets/account">{isEn ? 'Accounts & Backups' : '查看账户与备份'}</Link>
            </section>
          )}
          {dataStatus === 'error' ? (
            <section className="database-error-banner" role="alert">
              <strong>{isEn ? 'Could not safely load game data' : '游戏数据未能安全加载'}</strong>
              <span>
                {isEn
                  ? 'Some rules or data files failed verification.'
                  : '内置规则或数据文件未通过校验。'}
              </span>
              <p>
                {isEn
                  ? 'You can still read the guide. Repair the data files before running a new evaluation.'
                  : '鉴定入口会保留页面说明，但请先修复数据文件后再生成新评价。'}
              </p>
            </section>
          ) : null}
          {accountSummary?.accountDiagnostic ? (
            <section className="database-error-banner" role="alert">
              <strong>{isEn ? 'Check your local account' : '本地账户需要确认'}</strong>
              <p>
                {!isEn
                  ? accountSummary.accountDiagnostic.message
                  : accountSummary.accountDiagnostic.kind === 'invalid-account-records'
                    ? 'Older account IDs could not be read. Your accounts and assets are unchanged. Restore a valid backup or contact support.'
                    : accountSummary.hasAccount
                      ? 'The last selected account is unavailable. Showing the default account. Check My Assets. Your data and previous selection are unchanged.'
                      : 'The last selected account is unavailable. Select an account in My Assets. Your data and previous selection are unchanged.'}
              </p>
              <Link to="/assets/account">{isEn ? 'Accounts & Backups' : '查看账户与备份'}</Link>
            </section>
          ) : null}
          {showOnlineCalculationCard && onAllowOnlineCalculation ? (
            <OnlineCalculationConsent onAllow={onAllowOnlineCalculation} />
          ) : null}
          {children ?? <Outlet />}
        </F5VisualShell>
      </F5AccountSummaryProvider>
    )
  }

  return (
    <div className="app-shell app-shell--tactical">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <SodaMark />
          <button
            className="icon-button sidebar__close"
            onClick={closeSidebar}
            aria-label="关闭导航"
          >
            <X size={20} />
          </button>
        </div>
        <nav className="sidebar__nav" aria-label="主导航">
          {navigationGroups.map((group) => (
            <div className="nav-group" key={group.label || 'primary'}>
              {group.label ? <p className="nav-group__label">{group.label}</p> : null}
              {group.items.map(({ icon: Icon, label, path }) => {
                const current = isPrimaryCurrent(path)
                return (
                  <Link
                    key={path}
                    to={path}
                    aria-current={current ? 'page' : undefined}
                    className={`nav-item ${current ? 'nav-item--active' : ''}`}
                    onClick={closeSidebar}
                    onPointerEnter={() => preloadPlayerRoute(path)}
                    onFocus={() => preloadPlayerRoute(path)}
                  >
                    <Icon size={19} strokeWidth={2.1} />
                    <span className="nav-item__label">{label}</span>
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar__footer" aria-live="polite">
          <Link
            to="/system/help"
            onClick={closeSidebar}
            onPointerEnter={() => preloadPlayerRoute('/system/help')}
            onFocus={() => preloadPlayerRoute('/system/help')}
          >
            帮助与隐私
          </Link>
          <strong>本地数据</strong>
          <span className="sidebar-data-account">
            {accountHydrating
              ? '正在读取本地账户'
              : accountSummary?.hasAccount
                ? `当前账户 · ${accountSummary.name}`
                : '尚未选择账户'}
          </span>
          <div className="sidebar-data-counts" aria-label="当前账户数据范围">
            <span>{accountHydrating ? '—' : (accountSummary?.agentCount ?? 0)} 代理人</span>
            <span>{accountHydrating ? '—' : (accountSummary?.discCount ?? 0)} 驱动盘</span>
          </div>
          <div className="sidebar-data-progress">
            <span>本地范围就绪度</span>
            <strong>{localScopeProgress}%</strong>
            <progress aria-label="本地范围就绪度" max="100" value={localScopeProgress} />
          </div>
          <small>
            资料版本 {currentVersion.gameVersion} ·{' '}
            {systemFailed ? '环境异常' : systemReady ? '环境正常' : statusLabel}
          </small>
        </div>
      </aside>
      {sidebarOpen && (
        <button className="sidebar-backdrop" onClick={closeSidebar} aria-label="关闭导航" />
      )}
      <div className="app-main">
        <header className="topbar">
          <button
            className="icon-button topbar__menu"
            onClick={toggleSidebar}
            aria-label="打开导航"
          >
            <Menu size={21} />
          </button>
          {!location.pathname.startsWith('/assets') &&
          !location.pathname.startsWith('/development/') &&
          location.pathname !== '/system/scanner' &&
          routeMeta.backTo ? (
            <nav className="tactical-route-title" aria-label="返回路径">
              <BackNavigation to={routeMeta.backTo} />
            </nav>
          ) : null}
          <div className="tactical-status-strip" aria-label="账号状态">
            <span>
              <Users size={15} />{' '}
              {accountHydrating ? '正在读取本地账户' : `${accountSummary?.agentCount ?? 0} 代理人`}
            </span>
            <span>
              <Archive size={15} />{' '}
              {accountHydrating ? '仓库读取中' : `${accountSummary?.discCount ?? 0} 驱动盘`}
            </span>
            <span>资料版本 {currentVersion.gameVersion}</span>
            <span className={systemFailed ? 'is-error' : ''}>
              <ShieldCheck size={15} /> {systemFailed ? '环境异常' : '环境正常'}
            </span>
          </div>
        </header>
        <div
          className={`page-content ${location.pathname.startsWith('/optimizer') || location.pathname.startsWith('/loadouts') ? 'page-content--optimizer' : ''} ${location.pathname === '/' ? 'page-content--home' : ''} ${location.pathname.startsWith('/assets') ? 'page-content--assets' : ''}`}
        >
          {databaseStatus === 'error' && (
            <section className="database-error-banner" role="alert">
              <strong>
                {isEn ? 'Could not safely open local data' : '本地档案库未能安全打开'}
              </strong>
              <span>
                {isEn ? 'Database setup or migration failed.' : '数据库初始化或迁移失败。'}
              </span>
              <p>
                {isEn
                  ? 'Your inventory will be preserved. Keep this browser’s data and retry or contact support for recovery.'
                  : '现有数据不会被当作空仓库覆盖。请保留当前浏览器数据并重试，必要时联系支持恢复。'}
              </p>
            </section>
          )}
          {dataStatus === 'error' && (
            <section className="database-error-banner" role="alert">
              <strong>{isEn ? 'Could not safely load game data' : '游戏数据未能安全加载'}</strong>
              <span>
                {isEn
                  ? 'Some rules or data files failed verification.'
                  : '内置规则或数据文件未通过校验。'}
              </span>
              <p>
                {isEn
                  ? 'You can still read the guide. Repair the data files before running a new evaluation.'
                  : '鉴定入口会保留页面说明，但请先修复数据文件后再生成新评价。'}
              </p>
            </section>
          )}
          <main className="page-frame" id="main-content">
            {showOnlineCalculationCard && onAllowOnlineCalculation ? (
              <OnlineCalculationConsent onAllow={onAllowOnlineCalculation} />
            ) : null}
            {children ?? <Outlet />}
          </main>
        </div>
        <nav
          className={`mobile-nav ${location.pathname === '/workbench/disc-analysis' ? 'mobile-nav--task-hidden' : ''}`}
          aria-label="移动端主导航"
        >
          {mobileNavigation.map(({ icon: Icon, label, path }) => {
            const current = isPrimaryCurrent(path)
            return (
              <Link
                key={path}
                to={path}
                aria-current={current ? 'page' : undefined}
                className={`mobile-nav__item ${current ? 'mobile-nav__item--active' : ''}`}
              >
                <Icon size={20} />
                <span>{label}</span>
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
