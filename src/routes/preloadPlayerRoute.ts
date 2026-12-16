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
const idlePrimaryOrder: readonly { path: string; module: RouteModule }[] = [
  { path: '/assets', module: 'assets' },
  { path: '/development', module: 'development' },
  { path: '/warehouse/discs', module: 'warehouse' },
  { path: '/system/scanner', module: 'scanner' },
  { path: '/', module: 'home' },
]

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
  const request = routeModules[target]().catch(() => {
    pending.delete(target)
  })
  pending.set(target, request)
}

/** Low-priority idle warmup for lightweight primary routes (skips Save-Data / slow connections). */
export function scheduleIdlePrimaryRouteWarmup(currentPath: string): () => void {
  if (typeof window === 'undefined') return () => undefined
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection
  if (
    connection?.saveData ||
    connection?.effectiveType === 'slow-2g' ||
    connection?.effectiveType === '2g' ||
    connection?.effectiveType === '3g'
  ) {
    return () => undefined
  }
  const currentTarget = targetForPathname(currentPath.split(/[?#]/, 1)[0] ?? '')
  const queue = idlePrimaryOrder.filter(
    (entry) => entry.module !== currentTarget && !pending.has(entry.module),
  )
  if (!queue.length) return () => undefined

  let cancelled = false
  let timer: number | undefined
  let idleHandle: number | undefined
  let index = 0

  const step = () => {
    if (cancelled || index >= queue.length) return
    const next = queue[index++]!
    preloadPlayerRoute(next.path)
    if (index < queue.length) {
      timer = window.setTimeout(scheduleNext, 350)
    }
  }

  const scheduleNext = () => {
    if (cancelled) return
    if (typeof window.requestIdleCallback === 'function') {
      idleHandle = window.requestIdleCallback(step, { timeout: 2500 })
    } else {
      timer = window.setTimeout(step, 900)
    }
  }

  // Wait briefly after navigation settles so initial render and media stay uncontended.
  timer = window.setTimeout(scheduleNext, 2600)

  return () => {
    cancelled = true
    if (timer !== undefined) window.clearTimeout(timer)
    if (idleHandle !== undefined && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(idleHandle)
    }
  }
}
