import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Menu, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { allNavigationItems, getMobileNavigation, getNavigationGroups } from '../navigation'
import { syncDocumentLocale, useI18n } from '../i18n'
import {
  preloadPlayerRouteIntent,
  scheduleIdlePrimaryRouteWarmup,
} from '../routes/preloadPlayerRoute'
import { useDetailsDisclosureMotion } from '../motion/useDetailsDisclosureMotion'
import { useLocationPillMotion } from '../motion/useLocationPillMotion'
import { useSlidingIndicator } from '../motion/useSlidingIndicator'
import { usePointerSpotlight } from '../motion/usePointerSpotlight'
import { useRouteContentMotion } from '../motion/useRouteContentMotion'
import { discordInviteUrl } from '../releaseInfo'
import { LocaleSwitcher } from './LocaleSwitcher'
import { FizzCardLink, SponsorProvider, SponsorRail } from './SponsorSupport'
import { ReleaseNotes } from './ReleaseNotes'
import { TerminalRadio } from './TerminalRadio'
import { TestingBadge } from './TestingBadge'

const GlobalCommandPalette = lazy(() => import('./GlobalCommandPalette'))
const narrowNavigationQuery = '(max-width: 960px)'
const publicBuild = import.meta.env.VITE_SODA_PUBLIC_BUILD === 'true'
function subscribeNavigationWidth(onChange: () => void) {
  const media = window.matchMedia?.(narrowNavigationQuery)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}
function isNarrowNavigation() {
  return window.matchMedia?.(narrowNavigationQuery).matches ?? window.innerWidth <= 960
}

function subscribeDesktopScale(onChange: () => void) {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

const desktopBaselineWidth = 1920
const desktopMinScaleWidth = 1280
const desktopBaselineChromeTolerance = 24
const desktopMaxScale = 1.5

function desktopScale() {
  // Use outerWidth (stable across native browser zoom) as the desktop composition baseline.
  // Never scale from innerWidth, which shrinks under browser zoom and cancels magnification.
  // Snap within +/-24px of 1920 so OS window borders stay exact 1x without a large discontinuity.
  const windowWidth = window.outerWidth
  if (!Number.isFinite(windowWidth) || windowWidth < desktopMinScaleWidth) return 1
  if (Math.abs(windowWidth - desktopBaselineWidth) <= desktopBaselineChromeTolerance) return 1
  return Math.min(desktopMaxScale, windowWidth / desktopBaselineWidth)
}

function desktopTypeViewportUnit() {
  // Provide a stable 1% desktop width unit from outerWidth so fluid clamp() font sizes
  // preserve desktop composition at 100% zoom without shrinking under native browser zoom.
  const windowWidth = window.outerWidth
  if (!Number.isFinite(windowWidth) || windowWidth <= 0) return undefined
  return `${Math.round(windowWidth) / 100}px`
}

function routeSectionFor(path: string) {
  if (path.startsWith('/assets')) return 'assets'
  if (path.startsWith('/development')) return 'development'
  if (path.startsWith('/loadouts')) return 'teams'
  if (path.startsWith('/warehouse')) return 'warehouse'
  if (path.startsWith('/system')) return 'system'
  return 'home'
}

type F5VisualShellProps = {
  navigationPending?: boolean
  children: ReactNode
  currentPath: string
  currentTitle: string
  currentVersion: string
  account: {
    hydrating: boolean
    status: 'loading' | 'ready' | 'error'
    name: string
    agentCount: number
    discCount: number
    hasAccount: boolean
  }
  systemStatus: 'ready' | 'loading' | 'error'
  sidebarOpen: boolean
  closeSidebar: () => void
  toggleSidebar: () => void
  isPrimaryCurrent: (path: string) => boolean
}

export function F5VisualShell(props: F5VisualShellProps) {
  return (
    <SponsorProvider>
      <F5VisualShellContent {...props} />
    </SponsorProvider>
  )
}

function F5VisualShellContent({
  navigationPending = false,
  children,
  currentPath,
  currentTitle,
  currentVersion,
  account,
  systemStatus,
  sidebarOpen,
  closeSidebar,
  toggleSidebar,
  isPrimaryCurrent,
}: F5VisualShellProps) {
  const { locale, t } = useI18n()
  const [pendingVisible, setPendingVisible] = useState(false)
  useEffect(() => {
    if (!navigationPending) return
    const timer = window.setTimeout(() => setPendingVisible(true), 250)
    return () => {
      window.clearTimeout(timer)
      setPendingVisible(false)
    }
  }, [navigationPending])
  const showPendingTrack = navigationPending && pendingVisible
  useEffect(() => {
    if (import.meta.env.MODE === 'test') return
    return scheduleIdlePrimaryRouteWarmup(currentPath)
  }, [currentPath])
  useEffect(() => {
    syncDocumentLocale(locale)
  }, [locale])
  const localizedGroups = getNavigationGroups(locale)
  const localizedMobileNavigation = getMobileNavigation(locale)
  const shellRef = useRef<HTMLDivElement>(null)
  const pageFrameRef = useRef<HTMLElement>(null)
  const signalRef = useRef<HTMLSpanElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const navIndicatorRef = useRef<HTMLSpanElement>(null)
  const locationPillRef = useRef<HTMLDivElement>(null)
  const locationIconRef = useRef<HTMLSpanElement>(null)
  const locationLabelRef = useRef<HTMLElement>(null)
  const locationGhostRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const syncVisibility = () => {
      const state = document.hidden ? 'paused' : 'running'
      shellRef.current?.style.setProperty('--signal-play-state', state)
      signalRef.current?.style.setProperty('--signal-play-state', state)
    }
    syncVisibility()
    document.addEventListener('visibilitychange', syncVisibility)
    return () => document.removeEventListener('visibilitychange', syncVisibility)
  }, [])
  const railRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const restoreMenuFocusRef = useRef(false)
  const narrowNavigation = useSyncExternalStore(subscribeNavigationWidth, isNarrowNavigation)
  const scale = useSyncExternalStore(subscribeDesktopScale, desktopScale)
  const typeViewportUnit = useSyncExternalStore(subscribeDesktopScale, desktopTypeViewportUnit)
  const navigationDialogOpen = narrowNavigation && sidebarOpen
  const dismissNavigation = () => {
    restoreMenuFocusRef.current = narrowNavigation
    closeSidebar()
    // Route links close without restoring focus; AppShell owns the new page heading.
  }
  const isScanner = currentPath === '/system/scanner'
  const currentNavigation = allNavigationItems.find(({ path }) => isPrimaryCurrent(path))
  const currentNavigationIndex = currentNavigation
    ? allNavigationItems.indexOf(currentNavigation)
    : allNavigationItems.length
  const LocationIcon = currentNavigation?.icon
  const isWorkspaceRoute =
    isScanner ||
    currentPath.startsWith('/assets') ||
    currentPath.startsWith('/development') ||
    currentPath === '/warehouse/discs'
  usePointerSpotlight(
    pageFrameRef,
    '.button--primary, .button.primary, .primary-action, .primary, .home-primary-action, .f5v-box-team-primary, .f5v-box-analysis-entry__action, .sponsor-cross-link, .sponsor-support__byline a, .agent-tile-link, .object-card, .f5v-box-team-row',
  )
  useDetailsDisclosureMotion({ scope: pageFrameRef })
  useSlidingIndicator({
    containerRef: navRef,
    indicatorRef: navIndicatorRef,
    activeSelector: 'a[aria-current="page"]',
    activeKey: currentNavigation?.path ?? currentPath,
    axis: 'vertical',
    enabled: !narrowNavigation || sidebarOpen,
  })
  useLocationPillMotion({
    pillRef: locationPillRef,
    iconRef: locationIconRef,
    labelRef: locationLabelRef,
    ghostRef: locationGhostRef,
    title: currentTitle,
    sectionIndex: currentNavigationIndex,
    locale,
  })
  // Switching inventories updates the workspace in place, within the same page.
  const motionPath = currentPath.startsWith('/assets/') ? '/assets' : currentPath
  useRouteContentMotion(pageFrameRef, motionPath, navigationPending, signalRef)
  const scrollScannerFromInitialHeading = (event: KeyboardEvent<HTMLElement>) => {
    if (!isScanner || !(event.target instanceof HTMLElement)) return
    if (!event.target.matches('h1[tabindex="-1"]')) return
    const owner = pageFrameRef.current
    if (!owner || event.currentTarget !== owner) return
    const maxScrollTop = Math.max(0, owner.scrollHeight - owner.clientHeight)
    const pageStep = Math.max(40, Math.round(owner.clientHeight * 0.9))
    let nextTop: number | null = null
    switch (event.key) {
      case 'PageDown':
        nextTop = owner.scrollTop + pageStep
        break
      case 'PageUp':
        nextTop = owner.scrollTop - pageStep
        break
      case 'ArrowDown':
        nextTop = owner.scrollTop + 40
        break
      case 'ArrowUp':
        nextTop = owner.scrollTop - 40
        break
      case 'Home':
        nextTop = 0
        break
      case 'End':
        nextTop = maxScrollTop
        break
      case ' ':
        nextTop = owner.scrollTop + (event.shiftKey ? -pageStep : pageStep)
        break
    }
    if (nextTop === null) return
    event.preventDefault()
    owner.scrollTop = Math.max(0, Math.min(maxScrollTop, nextTop))
  }

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const onGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandPaletteOpen((open) => {
          if (!open && document.activeElement instanceof HTMLElement) {
            previousFocusRef.current = document.activeElement
          }
          return !open
        })
      }
    }
    window.addEventListener('keydown', onGlobalKeyDown)
    return () => window.removeEventListener('keydown', onGlobalKeyDown)
  }, [])

  const openCommandPalette = () => {
    if (document.activeElement instanceof HTMLElement) {
      previousFocusRef.current = document.activeElement
    }
    closeSidebar()
    setCommandPaletteOpen(true)
  }

  const closeCommandPalette = () => {
    setCommandPaletteOpen(false)
    previousFocusRef.current?.focus?.()
    previousFocusRef.current = null
  }

  useEffect(() => {
    if (navigationDialogOpen) closeRef.current?.focus()
    else if (restoreMenuFocusRef.current) {
      restoreMenuFocusRef.current = false
      if (narrowNavigation) menuRef.current?.focus()
    }
  }, [navigationDialogOpen, narrowNavigation])

  return (
    <div
      ref={shellRef}
      className="f5v-shell"
      data-slice-theme="bright-muted"
      data-route-section={routeSectionFor(currentPath)}
      style={
        {
          '--soda-ui-scale': narrowNavigation ? 1 : scale,
          ...(narrowNavigation || !typeViewportUnit ? {} : { '--soda-type-vw': typeViewportUnit }),
        } as CSSProperties
      }
    >
      <aside
        ref={railRef}
        id="primary-navigation-panel"
        className={`f5v-rail ${sidebarOpen ? 'is-open' : ''}`}
        inert={narrowNavigation && !sidebarOpen}
        aria-hidden={narrowNavigation && !sidebarOpen ? true : undefined}
        role={navigationDialogOpen ? 'dialog' : undefined}
        aria-modal={navigationDialogOpen ? true : undefined}
        aria-label={navigationDialogOpen ? t('shell.primaryNavAria') : undefined}
        onKeyDown={(event) => {
          if (!navigationDialogOpen) return
          if (event.key === 'Escape') {
            // The native top layer closes its own disclosure before the rail.
            if (
              (event.target as HTMLElement).closest('[popover]') ||
              railRef.current?.querySelector('.explanation__trigger[aria-expanded="true"]')
            )
              return
            event.preventDefault()
            dismissNavigation()
          } else if (event.key === 'Tab') {
            const items = railRef.current?.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled])',
            )
            const first = items?.[0]
            const last = items?.[items.length - 1]
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault()
              last?.focus()
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault()
              first?.focus()
            }
          }
        }}
      >
        <div className="f5v-brand-row">
          <Link
            className="f5v-brand"
            to="/"
            aria-label={t('shell.brandHomeAria')}
            onClick={closeSidebar}
          >
            <img
              className="f5v-brand-icon"
              src="/assets/soda-brand-icon.png"
              alt=""
              aria-hidden="true"
            />
            <span>
              <strong>Soda</strong>
              <small>Terminal</small>
            </span>
          </Link>
          <button
            ref={closeRef}
            type="button"
            className="f5v-rail-close"
            onClick={dismissNavigation}
            aria-label={t('shell.closeNavAria')}
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <nav ref={navRef} className="f5v-navigation" aria-label={t('shell.primaryNavAria')}>
          <span ref={navIndicatorRef} className="f5v-nav-indicator" aria-hidden="true" />
          {localizedGroups.flatMap((group) =>
            group.items.map(({ label, path, icon: Icon }) => {
              const current = isPrimaryCurrent(path)
              const destination = path === '/assets' && account.hasAccount ? '/assets/agents' : path
              const link = (
                <Link
                  key={path}
                  to={destination}
                  aria-current={current ? 'page' : undefined}
                  className={current ? 'is-current' : undefined}
                  onClick={closeSidebar}
                >
                  <Icon className="f5v-navigation__icon" aria-hidden="true" size={16} />
                  <span>{label}</span>
                </Link>
              )
              return path === '/loadouts/team' || path === '/warehouse/discs' ? (
                <div className="f5v-navigation__testing-row" key={path}>
                  {link}
                  <TestingBadge scope={path === '/loadouts/team' ? 'box' : 'discs'} />
                </div>
              ) : (
                link
              )
            }),
          )}
        </nav>
        <FizzCardLink />
        <SponsorRail />
        <div className="f5v-rail-footer">
          <button
            type="button"
            className="f5v-cmdk-bar"
            onClick={openCommandPalette}
            aria-keyshortcuts="Control+K Meta+K"
            aria-label={locale === 'en' ? 'Quick Jump (Ctrl+K)' : '快速跳转（Ctrl+K）'}
          >
            <Search className="f5v-cmdk-bar__icon" size={13} aria-hidden="true" />
            <span className="f5v-cmdk-bar__label">
              {locale === 'en' ? 'Quick jump…' : '快速跳转…'}
            </span>
            <span className="f5v-cmdk-bar__keys" aria-hidden="true">
              <kbd>Ctrl</kbd>
              <kbd>K</kbd>
            </span>
          </button>
          {locale === 'en' && (
            <a
              className="f5v-help-link f5v-discord-link"
              href={discordInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Join Discord <span aria-hidden="true">↗</span>
            </a>
          )}
          <div className="f5v-local-status">
            <div className="f5v-local-status__top">
              <span className="f5v-local-status__title" aria-live="polite">
                <i
                  className={`f5v-local-status__dot${systemStatus === 'error' ? ' is-error' : ''}`}
                  aria-hidden="true"
                />
                <strong>
                  {systemStatus === 'error'
                    ? t('shell.status.errorTitle')
                    : publicBuild
                      ? t('shell.status.publicTitle')
                      : t('shell.status.localTitle')}
                </strong>
              </span>
              <Link className="f5v-help-link" to="/system/help" onClick={closeSidebar}>
                {t('shell.helpAndPrivacy')}
              </Link>
            </div>
            <small className="f5v-local-status__desc" aria-live="polite">
              {systemStatus === 'error'
                ? t('shell.status.errorDesc')
                : systemStatus === 'loading'
                  ? t('shell.status.loadingDesc')
                  : publicBuild
                    ? t('shell.status.publicDesc')
                    : t('shell.status.localDesc')}
            </small>
          </div>
        </div>
      </aside>

      {navigationDialogOpen ? (
        <button
          type="button"
          className="f5v-backdrop"
          onClick={dismissNavigation}
          tabIndex={-1}
          aria-hidden="true"
          aria-label={t('shell.closeNavAria')}
        />
      ) : null}

      <div className="f5v-content" inert={navigationDialogOpen}>
        <div className="f5v-workspace-color-field" aria-hidden="true" />
        <header className="f5v-topbar">
          <button
            ref={menuRef}
            type="button"
            className="f5v-menu"
            onClick={toggleSidebar}
            aria-label={t('shell.openNavAria')}
            aria-expanded={navigationDialogOpen}
            aria-controls="primary-navigation-panel"
          >
            <Menu aria-hidden="true" size={21} />
          </button>
          <div className="f5v-topbar-leading">
            <div className="f5v-location-slot">
              <div
                ref={locationPillRef}
                className="f5v-location"
                aria-label={t('shell.currentLocationAria')}
              >
                {LocationIcon ? (
                  <span ref={locationIconRef} className="f5v-location__mark" aria-hidden="true">
                    <LocationIcon size={16} />
                  </span>
                ) : null}
                <span className="f5v-location__label-stage">
                  <span ref={locationGhostRef} className="f5v-location__ghost" aria-hidden="true" />
                  <strong ref={locationLabelRef}>{currentTitle}</strong>
                </span>
              </div>
            </div>
            <TerminalRadio signalRef={signalRef} />
          </div>
          <div className="f5v-topbar-tools">
            <LocaleSwitcher />
            <ReleaseNotes currentPath={currentPath} />
            <div className="f5v-account-strip" aria-label={t('shell.account.aria')}>
              <strong>{t('shell.account.label')}</strong>
              <span>
                {account.status === 'error'
                  ? t('shell.account.error')
                  : account.status === 'loading'
                    ? t('shell.account.loading')
                    : account.hasAccount
                      ? account.name
                      : t('shell.account.empty')}
              </span>
              <span>
                {account.status === 'error'
                  ? t('shell.account.unknown')
                  : account.status === 'loading'
                    ? t('shell.account.loading')
                    : t('shell.account.counts', {
                        agentCount: account.agentCount,
                        discCount: account.discCount,
                      })}
              </span>
              <b
                data-version={currentVersion}
                title={t('shell.account.dataVersion', { version: currentVersion })}
              >
                <span>{t('shell.account.dataVersion', { version: currentVersion })}</span>
              </b>
            </div>
          </div>
        </header>
        <div className={`f5v-page-content ${isWorkspaceRoute ? 'is-workspace' : 'is-page'}`}>
          <span
            className="f5v-route-track"
            data-pending={showPendingTrack ? 'true' : undefined}
            aria-hidden="true"
          >
            <span className="f5v-route-signal" />
          </span>
          {showPendingTrack ? (
            <span className="sr-only" role="status">
              {t('shell.openingPage')}
            </span>
          ) : null}
          <main
            ref={pageFrameRef}
            className="f5v-page-frame"
            id="main-content"
            data-f5-scroll-owner
            aria-busy={navigationPending || undefined}
            onKeyDown={scrollScannerFromInitialHeading}
            onPointerOverCapture={(event) => preloadPlayerRouteIntent(event.target)}
            onFocusCapture={(event) => preloadPlayerRouteIntent(event.target)}
            onPointerDownCapture={(event) => preloadPlayerRouteIntent(event.target)}
          >
            {children}
          </main>
        </div>
        <nav className="f5v-mobile-navigation" aria-label={t('shell.mobileNavAria')}>
          {localizedMobileNavigation.map(({ icon: Icon, label, path }) => {
            const current = isPrimaryCurrent(path)
            const destination = path === '/assets' && account.hasAccount ? '/assets/agents' : path
            return (
              <Link
                key={path}
                to={destination}
                aria-current={current ? 'page' : undefined}
                className={current ? 'is-current' : undefined}
              >
                <Icon aria-hidden="true" size={20} />
                <span>{label}</span>
              </Link>
            )
          })}
        </nav>
      </div>
      {commandPaletteOpen ? (
        <Suspense fallback={null}>
          <GlobalCommandPalette hasAccount={account.hasAccount} onClose={closeCommandPalette} />
        </Suspense>
      ) : null}
    </div>
  )
}
