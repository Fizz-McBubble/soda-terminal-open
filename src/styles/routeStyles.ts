import f5StylesheetHref from './f5-golden.css?url'
import scannerStyles from './f5-route-scan.css?url'
import assetStyles from './f5-route-assets.css?url'
import teamStyles from '../pages/team-loadout-overview.css?url'
import warehouseStyles from './f5-route-warehouse.css?url'
import finishStyles from './f5-route-finish.css?url'

export type RouteStyleScope = 'f5' | 'legacy'

export const LEGACY_TOOL_PATHS = ['/system/data/review-dev', '/system/data/audit'] as const

// Preserve the original cascade regardless of the order in which pages open.
const routeStyles = {
  f5: {
    id: 'soda-route-styles-f5',
    href: f5StylesheetHref,
  },
  scanner: { id: 'soda-route-styles-scanner', href: scannerStyles },
  assets: { id: 'soda-route-styles-assets', href: assetStyles },
  team: { id: 'soda-route-styles-team', href: teamStyles },
  warehouse: { id: 'soda-route-styles-warehouse', href: warehouseStyles },
  finish: { id: 'soda-route-styles-finish', href: finishStyles },
  legacy: {
    id: 'soda-route-styles-legacy',
  },
} as const

type Sheet = keyof typeof routeStyles
type Workspace = Exclude<Sheet, RouteStyleScope | 'finish'>
const order = Object.keys(routeStyles) as Sheet[]

export function getRouteStyleScope(pathname: string): RouteStyleScope {
  // Only the two development-only tools retain the old layout. Public redirects
  // and invalid URLs share the current shell, including before route resolution.
  return import.meta.env.DEV &&
    LEGACY_TOOL_PATHS.includes(pathname as (typeof LEGACY_TOOL_PATHS)[number])
    ? 'legacy'
    : 'f5'
}

// Fetch the route sheet without applying it to the departing page.
export function preloadWorkspaceStyles(scope: Workspace) {
  const { id, href } = routeStyles[scope]
  if (document.getElementById(id) || document.getElementById(id + '-preload')) return
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'style'
  link.href = href
  link.id = id + '-preload'
  link.addEventListener('error', () => link.remove(), { once: true })
  document.head.append(link)
}

function ensureStylesheet(documentRoot: Document, scope: Sheet) {
  const config = routeStyles[scope]
  const existing = documentRoot.getElementById(config.id)
  if (existing instanceof HTMLLinkElement) return existing

  const link = documentRoot.createElement('link')
  link.id = config.id
  link.rel = 'stylesheet'
  if (scope === 'legacy') {
    if (!import.meta.env.DEV) throw new Error('legacy_stylesheet_development_only')
    // Keep the legacy asset outside the production graph as well as the DOM.
    // The import is erased in production; development tools load it on demand.
    void import('../styles.css?url').then(
      ({ default: href }) => {
        link.href = href
      },
      () => link.dispatchEvent(new Event('error')),
    )
  } else link.href = routeStyles[scope].href
  link.dataset.sodaRouteStyles = scope
  const next = order
    .slice(order.indexOf(scope) + 1)
    .map((key) => documentRoot.getElementById(routeStyles[key].id))
    .find(Boolean)
  documentRoot.head.insertBefore(link, next ?? null)
  documentRoot.getElementById(config.id + '-preload')?.remove()
  return link
}

export function applyRouteStyleScope(
  pathname: string,
  documentRoot: Document = document,
): RouteStyleScope {
  const activeScope = getRouteStyleScope(pathname)

  // Only fetch the selected scope on first entry. Previously even a home-only visit created
  // the legacy link before disabling it, allowing the browser to schedule an unused stylesheet.
  ensureStylesheet(documentRoot, activeScope)
  if (activeScope === 'f5') ensureStylesheet(documentRoot, 'finish')
  for (const scope of order) {
    const stylesheet = documentRoot.getElementById(routeStyles[scope].id)
    if (!(stylesheet instanceof HTMLLinkElement)) continue
    const active = (scope === 'legacy') === (activeScope === 'legacy')
    const media = active ? 'all' : 'not all'
    const ariaDisabled = String(!active)
    if (stylesheet.disabled !== !active) stylesheet.disabled = !active
    if (stylesheet.media !== media) stylesheet.media = media
    if (stylesheet.getAttribute('aria-disabled') !== ariaDisabled)
      stylesheet.setAttribute('aria-disabled', ariaDisabled)
  }

  if (documentRoot.documentElement.dataset.sodaStyleScope !== activeScope)
    documentRoot.documentElement.dataset.sodaStyleScope = activeScope
  return activeScope
}

export function waitForRouteStyleScope(
  scope: RouteStyleScope,
  documentRoot: Document = document,
  timeoutMs = 15000,
): Promise<void> {
  const targets: Sheet[] = scope === 'legacy' ? ['legacy'] : ['f5', 'finish']
  return Promise.all(
    targets.map((key) => waitForSheet(documentRoot.getElementById(routeStyles[key].id), timeoutMs)),
  ).then(() => undefined)
}

// React Router starts a loader in parallel with the page module and waits for both.
// Remove failed links so later navigation can start a fresh request.
export function workspaceStyles(scope: Workspace) {
  return async () => {
    const link = ensureStylesheet(document, scope)
    // A disabled link has no sheet in Chrome. Keep it outside the legacy layout
    // until the router commits the page, but let its loader finish first.
    if (import.meta.env.DEV && document.documentElement.dataset.sodaStyleScope === 'legacy') {
      link.media = 'not all'
      link.disabled = false
    }
    try {
      await waitForSheet(link, 15_000)
    } catch (error) {
      link.remove()
      throw error
    }
    return null
  }
}

function waitForSheet(link: HTMLElement | null, timeoutMs: number): Promise<void> {
  if (!(link instanceof HTMLLinkElement))
    return Promise.reject(new Error('route_stylesheet_missing'))
  if (link.sheet) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer)
      link.removeEventListener('load', onLoad)
      link.removeEventListener('error', onError)
      if (error) reject(error)
      else resolve()
    }
    const onLoad = () => finish()
    const onError = () => finish(new Error('route_stylesheet_unavailable'))
    const timer = setTimeout(() => finish(new Error('route_stylesheet_timeout')), timeoutMs)
    link.addEventListener('load', onLoad, { once: true })
    link.addEventListener('error', onError, { once: true })
    if (link.sheet) finish()
  })
}
