import { preloadWorkspaceStyles } from '../styles/routeStyles'

const routeModules = {
  home: () => import('../pages/DashboardPage'),
  assets: () => import('../pages/AssetCenterPage'),
  development: () => import('../pages/AgentDevelopmentGoldenDirectoryPage'),
  workbench: () => import('../pages/AgentDevelopmentWorkbenchPage'),
  comparison: () => import('../pages/AgentLoadoutComparisonPage'),
  team: () => import('../pages/optimizer/TeamPicker'),
  teamDetail: () =>
    Promise.all([import('../pages/OptimizerFlowPage'), import('../pages/TeamPlan')]),
  savedPlan: () => import('../pages/optimizer/SavedPlanRoute'),
  warehouse: () => import('../pages/WarehouseDiscsPage'),
  scanner: () => import('../pages/ScannerAssistantPage'),
  help: () => import('../pages/HelpAndPrivacyPage'),
} as const

type RouteModule = keyof typeof routeModules
const pending = new Map<RouteModule, Promise<unknown>>()

function targetForPathname(pathname: string): RouteModule | null {
  if (pathname === '/' || pathname === '') return 'home'
  if (pathname.startsWith('/assets')) return 'assets'
  if (pathname === '/development') return 'development'
  if (/^\/development\/[^/]+\/loadouts$/.test(pathname)) return 'comparison'
  if (pathname.startsWith('/development/')) return 'workbench'
  if (pathname.startsWith('/loadouts/plans/')) return 'savedPlan'
  if (
    pathname.startsWith('/loadouts/team/') &&
    !['/loadouts/team/portfolio', '/loadouts/team/result'].includes(pathname)
  )
    return 'teamDetail'
  if (pathname.startsWith('/loadouts/team')) return 'team'
  if (pathname === '/warehouse/discs') return 'warehouse'
  if (pathname === '/system/scanner') return 'scanner'
  if (pathname === '/system/help') return 'help'
  return null
}

/** Actual content links and callback buttons share the same navigation-intent boundary. */
export function preloadPlayerRouteIntent(
  target: EventTarget | null,
  warm: (path: string) => void = preloadPlayerRoute,
): void {
  if (!(target instanceof Element)) return
  const control = target.closest('a[href], [data-player-route]')
  if (!control || control.matches(':disabled, [aria-disabled="true"]')) return
  const path = control.getAttribute('data-player-route') ?? control.getAttribute('href')
  if (!path) return
  if (path.startsWith('/')) {
    const pathname = path.split(/[?#]/, 1)[0]!
    const routeModule = targetForPathname(pathname)
    if (routeModule && pending.has(routeModule)) return
    warm(pathname)
    return
  }
  const url = new URL(path, window.location.href)
  if (url.origin !== window.location.origin) return
  warm(url.pathname)
}

/** Navigation intent warms only the page that the player is about to open. */
export function preloadPlayerRoute(path: string): void {
  const pathname = path.split(/[?#]/, 1)[0] ?? ''
  const target = targetForPathname(pathname)
  if (!target || pending.has(target)) return
  if (target === 'workbench' || target === 'assets') preloadWorkspaceStyles('assets')
  if (target === 'team' || target === 'teamDetail' || target === 'savedPlan')
    preloadWorkspaceStyles('team')
  if (target === 'scanner' || target === 'warehouse') preloadWorkspaceStyles(target)
  const request = routeModules[target]().catch(() => {
    pending.delete(target)
  })
  pending.set(target, request)
}

function allowRouteWarmup() {
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection
  return !connection?.saveData && !['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? '')
}

/** Only the visible, populated directory has a predictable next step. Warm code, never an account. */
export function scheduleWorkbenchWarmup(agentId: string) {
  if (!allowRouteWarmup() || pending.has('workbench')) return
  const warm = () => {
    if (document.visibilityState === 'visible') preloadPlayerRoute('/development/' + agentId)
  }
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(warm, { timeout: 600 })
    return () => window.cancelIdleCallback(handle)
  }
  const timer = window.setTimeout(warm, 160)
  return () => window.clearTimeout(timer)
}
