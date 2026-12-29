import {
  lazy,
  Suspense,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Menu, Moon, Sun, X } from 'lucide-react'
import { useSodaPalette } from './useSodaPalette'
import '../styles/f5-palette.css'
import { Link } from 'react-router-dom'
import {
  getActiveNavigation,
  getMobileNavigation,
  getNavigationGroups,
  routeSectionFor,
} from '../navigation'
import { syncDocumentLocale, useI18n } from '../i18n/core'
import { preloadPlayerRouteIntent } from '../routes/preloadPlayerRoute'
import { useDetailsDisclosureMotion } from '../motion/useDetailsDisclosureMotion'
import { useLocationPillMotion } from '../motion/useLocationPillMotion'
import { useSlidingIndicator } from '../motion/useSlidingIndicator'
import { usePointerSpotlight } from '../motion/usePointerSpotlight'
import { useRouteContentMotion } from '../motion/useRouteContentMotion'
import { useRouteViewTransition } from '../motion/viewTransition'
import { F5RailFooter } from './F5RailFooter'
import { useShellViewport } from './useShellViewport'
import { scrollScannerFromInitialHeading } from './scrollScannerFromInitialHeading'
import { LocaleSwitcher } from './LocaleSwitcher'
import { FizzCardLink, SponsorProvider, SponsorRail } from './SponsorSupport'
import { ReleaseNotes } from './ReleaseNotes'
import { TerminalRadio } from './TerminalRadio'
import { TestingBadge } from './TestingBadge'
import { ReleaseUpdateNotice } from '../offline/ReleaseUpdateNotice'

const GlobalCommandPalette = lazy(() => import('./GlobalCommandPalette'))

type F5VisualShellProps = {
  navigationPending?: boolean
  children: ReactNode
  currentPath: string
  currentTitle: string
  currentVersion: string
  account: {
    accountId?: string | null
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
  const { palette, togglePalette } = useSodaPalette()
  const paletteLabel = t(palette === 'light' ? 'shell.switchDark' : 'shell.switchLight')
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
  const { narrowNavigation, scale, typeViewportUnit } = useShellViewport()
  const viewTransition = useRouteViewTransition()
  const navigationDialogOpen = narrowNavigation && sidebarOpen
  const dismissNavigation = () => {
    restoreMenuFocusRef.current = narrowNavigation
    closeSidebar()
    // Route links close without restoring focus; AppShell owns the new page heading.
  }
  const isScanner = currentPath === '/system/scanner'
  const { currentNavigation, currentNavigationIndex } = getActiveNavigation(isPrimaryCurrent)
  const LocationIcon = currentNavigation?.icon
  const isWorkspaceRoute =
    isScanner ||
    currentPath.startsWith('/assets') ||
    currentPath.startsWith('/development') ||
    currentPath === '/warehouse/discs'
  usePointerSpotlight(
    pageFrameRef,
    '.button--primary, .button.primary, .primary-action, .primary, .home-primary-action, .f5v-box-team-primary, .f5v-box-analysis-entry__action, .sponsor-cross-link, .sponsor-support__byline a, .f5v-box-team-row, .team-scene-layout, .f5v-box-analysis-entry--ready > .f5v-box-analysis-entry__content, .scanner-workbench__method, .editor .identity',
  )
  useDetailsDisclosureMotion({ scope: pageFrameRef })
  useSlidingIndicator({
    containerRef: navRef,
    indicatorRef: navIndicatorRef,
    activeSelector: 'a[aria-current="page"]',
    activeKey: currentNavigation?.path ?? currentPath,
    axis: 'vertical',
    measureAfterLayout: true,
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
  // Include inventory tabs in the entrance, but keep filter changes in place.
  const { attachFrame, routePending, showPendingTrack } = useRouteContentMotion(
    pageFrameRef,
    currentPath,
    navigationPending,
    signalRef,
    account.accountId,
  )

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const openCommandPalette = () => {
    // The rail hands off to Quick Jump. A confirmation or another modal owns its keyboard.
    if (
      document.querySelector(
        'dialog[open], [aria-modal="true"]:not(dialog, #primary-navigation-panel)',
      )
    )
      return
    const opener = navigationDialogOpen ? menuRef.current : document.activeElement
    previousFocusRef.current = opener instanceof HTMLElement ? opener : null
    closeSidebar()
    setCommandPaletteOpen(true)
  }

  const closeCommandPalette = () => setCommandPaletteOpen(false)
  const toggleCommandPalette = useEffectEvent(() => {
    if (commandPaletteOpen) closeCommandPalette()
    else openCommandPalette()
  })
  useEffect(() => {
    const onGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      if (!event.repeat) toggleCommandPalette()
    }
    window.addEventListener('keydown', onGlobalKeyDown)
    return () => window.removeEventListener('keydown', onGlobalKeyDown)
  }, [])

  // Restore only after React removes inert, including on a second shortcut.
  useLayoutEffect(() => {
    if (commandPaletteOpen) return
    const opener = previousFocusRef.current
    previousFocusRef.current = null
    if (opener?.isConnected) {
      const target = opener.closest('[inert]') ? menuRef.current : opener
      target?.focus({ preventScroll: true })
    }
  }, [commandPaletteOpen])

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
      data-palette={palette}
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
        inert={commandPaletteOpen || (narrowNavigation && !sidebarOpen)}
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
            viewTransition={viewTransition && currentPath !== '/'}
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
            type="button"
            className="f5v-palette-toggle"
            aria-label={paletteLabel}
            title={paletteLabel}
            onClick={togglePalette}
          >
            {palette === 'light' ? (
              <Moon aria-hidden="true" size={17} />
            ) : (
              <Sun aria-hidden="true" size={17} />
            )}
          </button>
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
                  viewTransition={viewTransition && currentPath !== destination}
                  aria-current={current ? 'page' : undefined}
                  className={current ? 'is-current' : undefined}
                  onPointerDown={(event) => preloadPlayerRouteIntent(event.target)}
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
        <F5RailFooter
          viewTransition={viewTransition && currentPath !== '/system/help'}
          openCommandPalette={openCommandPalette}
          closeSidebar={closeSidebar}
          systemStatus={systemStatus}
        />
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

      <div className="f5v-content" inert={navigationDialogOpen || commandPaletteOpen}>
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
            <TerminalRadio signalRef={signalRef} palette={palette} />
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
          {import.meta.env.VITE_SODA_COMMUNITY_BUILD === 'true' && (
            <ReleaseUpdateNotice
              home={
                currentPath === '/' &&
                systemStatus === 'ready' &&
                account.status === 'ready' &&
                !account.hydrating &&
                !routePending &&
                !navigationPending &&
                !navigationDialogOpen &&
                !commandPaletteOpen
              }
            />
          )}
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
            ref={attachFrame}
            className="f5v-page-frame"
            id="main-content"
            data-f5-scroll-owner
            aria-busy={routePending || undefined}
            onKeyDown={
              isScanner
                ? (event) => scrollScannerFromInitialHeading(event, pageFrameRef.current)
                : undefined
            }
            onPointerOverCapture={(event) => preloadPlayerRouteIntent(event.target)}
            onFocusCapture={(event) => preloadPlayerRouteIntent(event.target)}
            onPointerDownCapture={(event) => preloadPlayerRouteIntent(event.target)}
          >
            {children}
          </main>
        </div>
        <nav
          className="f5v-mobile-navigation"
          aria-label={t('shell.mobileNavAria')}
          onPointerDownCapture={(event) => preloadPlayerRouteIntent(event.target)}
        >
          {localizedMobileNavigation.map(({ icon: Icon, label, path }) => {
            const current = isPrimaryCurrent(path)
            const destination = path === '/assets' && account.hasAccount ? '/assets/agents' : path
            return (
              <Link
                key={path}
                to={destination}
                viewTransition={viewTransition && currentPath !== destination}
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
