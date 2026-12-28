import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  applyRouteStyleScope,
  getRouteStyleScope,
  preloadWorkspaceStyles,
  waitForRouteStyleScope,
  workspaceStyles,
} from './routeStyles'

// Vitest disables CSS asset handling; retain the URL-module contract here.
vi.mock('../styles.css?url', () => ({ default: '/src/styles.css' }))

function stylesheet(
  scope: 'f5' | 'legacy' | 'scanner' | 'assets' | 'team' | 'warehouse' | 'finish',
) {
  return document.querySelector<HTMLLinkElement>(`link[data-soda-route-styles='${scope}']`)
}

describe('route style isolation', () => {
  it('fetches a route stylesheet once without applying it until entry', async () => {
    const id = 'soda-route-styles-scanner-preload'
    preloadWorkspaceStyles('scanner')
    const hint = document.getElementById(id) as HTMLLinkElement
    expect(hint.rel).toBe('preload')
    expect(hint.as).toBe('style')
    expect(stylesheet('scanner')).toBeNull()
    hint.dispatchEvent(new Event('error'))
    expect(hint.isConnected).toBe(false)
    preloadWorkspaceStyles('scanner')
    preloadWorkspaceStyles('scanner')
    expect(document.querySelectorAll('#' + id)).toHaveLength(1)
    const ready = workspaceStyles('scanner')()
    const sheet = stylesheet('scanner')!
    expect(sheet.href).toBe(hint.href)
    sheet.dispatchEvent(new Event('load'))
    await ready
    preloadWorkspaceStyles('scanner')
    expect(document.getElementById(id)).toBeNull()
  })

  afterEach(() => {
    document.querySelectorAll('link[data-soda-route-styles]').forEach((link) => link.remove())
    delete document.documentElement.dataset.sodaStyleScope
  })

  it('maps the accepted F5 routes and the team entry to the isolated F5 stylesheet', () => {
    expect(getRouteStyleScope('/')).toBe('f5')
    expect(getRouteStyleScope('/system/scanner')).toBe('f5')
    expect(getRouteStyleScope('/system/help')).toBe('f5')
    expect(getRouteStyleScope('/system/data/import-discs')).toBe('f5')
    expect(getRouteStyleScope('/assets')).toBe('f5')
    expect(getRouteStyleScope('/assets/agents')).toBe('f5')
    expect(getRouteStyleScope('/development')).toBe('f5')
    expect(getRouteStyleScope('/development/agent-billy')).toBe('f5')
    expect(getRouteStyleScope('/loadouts/team')).toBe('f5')
    expect(getRouteStyleScope('/loadouts/team/team-r8-billy')).toBe('f5')
    expect(getRouteStyleScope('/loadouts/plans/plan-saved-team')).toBe('f5')
    expect(getRouteStyleScope('/warehouse/discs')).toBe('f5')
  })

  it('disables legacy CSS on F5 routes', () => {
    expect(applyRouteStyleScope('/')).toBe('f5')

    expect(stylesheet('f5')).toMatchObject({ disabled: false, media: 'all' })
    expect(stylesheet('legacy')).toBeNull()
    expect(document.documentElement).toHaveAttribute('data-soda-style-scope', 'f5')
  })

  it('only enables the legacy stylesheet for development tools', async () => {
    applyRouteStyleScope('/system/scanner')
    expect(applyRouteStyleScope('/system/data/review-dev')).toBe('legacy')

    expect(stylesheet('f5')).toMatchObject({ disabled: true, media: 'not all' })
    expect(stylesheet('legacy')).toMatchObject({ disabled: false, media: 'all' })
    expect(document.documentElement).toHaveAttribute('data-soda-style-scope', 'legacy')
    expect(stylesheet('finish')).toMatchObject({ disabled: true, media: 'not all' })
    expect(document.querySelectorAll('link[data-soda-route-styles]')).toHaveLength(3)
    await vi.waitFor(() =>
      expect(stylesheet('legacy')?.getAttribute('href')).toContain('styles.css'),
    )
  })

  it('leaves the active stylesheet untouched while navigating within the same shell', () => {
    applyRouteStyleScope('/')
    const link = stylesheet('f5')
    const observer = new MutationObserver(() => undefined)
    observer.observe(document.head, { attributes: true, childList: true, subtree: true })
    observer.observe(document.documentElement, { attributes: true })
    for (const path of ['/assets/account', '/system/scanner', '/development', '/loadouts/team']) {
      applyRouteStyleScope(path)
      expect(stylesheet('f5')).toBe(link)
    }
    expect(observer.takeRecords()).toHaveLength(0)
    observer.disconnect()
  })

  it('keeps invalid URLs and old redirects in the current public stylesheet', () => {
    for (const path of [
      '/missing-page',
      '/system/scannerhttps%3A/sodaterminal.com/system/scanner',
      '/loadouts/agent',
      '/system/data',
      '/system/scanner/',
    ]) {
      expect(applyRouteStyleScope(path)).toBe('f5')
      expect(stylesheet('legacy')).toBeNull()
    }
  })

  it('keeps the current shell styled when entering saved plans from the team workspace', () => {
    applyRouteStyleScope('/loadouts/team')
    for (const path of ['/loadouts/plans/plan-saved-team']) {
      expect(applyRouteStyleScope(path)).toBe('f5')
      expect(stylesheet('f5')).toMatchObject({ disabled: false, media: 'all' })
      expect(stylesheet('legacy')).toBeNull()
    }
  })

  it('waits for the active stylesheet before allowing the public app to render', async () => {
    applyRouteStyleScope('/')
    const pending = waitForRouteStyleScope('f5')
    stylesheet('f5')?.dispatchEvent(new Event('load'))
    stylesheet('finish')?.dispatchEvent(new Event('load'))
    await expect(pending).resolves.toBeUndefined()
  })

  it('keeps the original cascade when pages are opened out of order and reuses loaded styles', async () => {
    applyRouteStyleScope('/')
    const order = () =>
      Array.from(
        document.querySelectorAll<HTMLLinkElement>('link[data-soda-route-styles]'),
        (link) => link.dataset.sodaRouteStyles,
      )
    expect(order()).toEqual(['f5', 'finish'])
    for (const key of ['warehouse', 'team', 'scanner', 'assets'] as const) {
      const pending = workspaceStyles(key)()
      stylesheet(key)?.dispatchEvent(new Event('load'))
      await expect(pending).resolves.toBeNull()
    }
    expect(order()).toEqual(['f5', 'scanner', 'assets', 'team', 'warehouse', 'finish'])
    const team = stylesheet('team')
    Object.defineProperty(team, 'sheet', { value: {} })
    await workspaceStyles('team')()
    expect(stylesheet('team')).toBe(team)
    applyRouteStyleScope('/system/data/audit')
    expect(team).toMatchObject({ disabled: true, media: 'not all' })
    const back = workspaceStyles('team')()
    expect(team).toMatchObject({ disabled: false, media: 'not all' })
    await back
    applyRouteStyleScope('/loadouts/team')
    expect(team).toMatchObject({ disabled: false, media: 'all' })
  })

  it('does not leave a broken stylesheet pinned on the next navigation', async () => {
    applyRouteStyleScope('/')
    const failed = workspaceStyles('scanner')()
    const broken = stylesheet('scanner')
    broken?.dispatchEvent(new Event('error'))
    await expect(failed).rejects.toThrow('route_stylesheet_unavailable')
    expect(broken?.isConnected).toBe(false)
    const retry = workspaceStyles('scanner')()
    expect(stylesheet('scanner')).not.toBe(broken)
    stylesheet('scanner')?.dispatchEvent(new Event('load'))
    await expect(retry).resolves.toBeNull()
  })

  it('waits for the responsive rules even when base styles are cached', async () => {
    applyRouteStyleScope('/')
    const pending = waitForRouteStyleScope('f5')
    stylesheet('f5')?.dispatchEvent(new Event('load'))
    stylesheet('finish')?.dispatchEvent(new Event('error'))
    await expect(pending).rejects.toThrow('route_stylesheet_unavailable')
  })

  it('fails closed when the public route stylesheet cannot load', async () => {
    applyRouteStyleScope('/')
    const pending = waitForRouteStyleScope('f5')
    stylesheet('finish')?.dispatchEvent(new Event('load'))
    stylesheet('f5')?.dispatchEvent(new Event('error'))
    await expect(pending).rejects.toThrow('route_stylesheet_unavailable')
  })
})
