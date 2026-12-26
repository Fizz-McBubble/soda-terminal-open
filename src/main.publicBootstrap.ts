import { createElement, StrictMode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import { applySodaPalette } from './styles/sodaPalette'
import { preloadHomeHeroImage } from './assets/homeHeroImage'
import { getAppLocale, persistExplicitQueryLocale, syncDocumentLocale } from './i18n/locale'
import { schedulePublicOfflineShell } from './offline/schedulePublicOfflineShell'
import { applyRouteStyleScope, waitForRouteStyleScope } from './styles/routeStyles'
import { showStartupRecovery } from './startupRecovery'
import {
  attemptStaleChunkReload,
  installStaleChunkRecovery,
  isStaleChunkError,
} from './utils/staleChunkRecovery'

type AfterMount = () => void | Promise<void>

export type BootstrapPublicAppOptions = {
  preloadHero?: boolean
  timeoutMs?: number
  onRecovery?: (stage: 'application' | 'styles', retry: () => void) => void
  mountApp?: (App: ComponentType) => void
  afterMount?: AfterMount
}

let activeBootstrapAttempt = 0

export function resetBootstrapStateForTesting() {
  activeBootstrapAttempt = 0
}

function prepareStyles() {
  const scope = applyRouteStyleScope(window.location.pathname)
  // Observe failure immediately, even if the route chunk is still downloading.
  return waitForRouteStyleScope(scope).then(
    () => true,
    () => false,
  )
}

export function mountPublicApp(
  App: ComponentType,
  options: {
    afterMount?: AfterMount
    stylesReady?: Promise<boolean>
    isCurrent?: () => boolean
  } = {},
) {
  void (options.stylesReady ?? prepareStyles()).then(async (ready) => {
    if (options.isCurrent && !options.isCurrent()) return
    if (!ready) return showStartupRecovery('styles')
    createRoot(document.getElementById('root')!).render(
      createElement(StrictMode, null, createElement(App)),
    )
    await (options.afterMount ?? schedulePublicOfflineShell)()
  })
}

/** Load the route and its stylesheet together. Never mount a superseded attempt. */
export function bootstrapPublicApp(
  loader: () => Promise<{ default: ComponentType }>,
  options: BootstrapPublicAppOptions = {},
): () => void {
  applySodaPalette()
  installStaleChunkRecovery()
  document.querySelector('.soda-startup-hint')?.removeAttribute('data-await-entry')
  const timeoutMs = options.timeoutMs ?? 15_000
  const onRecovery = options.onRecovery ?? showStartupRecovery
  const attempt = ++activeBootstrapAttempt
  persistExplicitQueryLocale()
  syncDocumentLocale(getAppLocale())
  if (options.preloadHero !== false) preloadHomeHeroImage()
  // Standalone entries (installer feedback) have their own styles and no app shell.
  const stylesReady = options.mountApp ? undefined : prepareStyles()
  let settled = false
  let cancelled = false
  const isCurrent = () => !cancelled && activeBootstrapAttempt === attempt
  const retry = () => {
    if (isCurrent()) bootstrapPublicApp(loader, options)
  }
  const timer = setTimeout(() => {
    if (settled || !isCurrent()) return
    settled = true
    onRecovery('application', retry)
  }, timeoutMs)

  loader().then(
    ({ default: App }) => {
      if (settled || !isCurrent()) return
      settled = true
      clearTimeout(timer)
      if (options.mountApp) options.mountApp(App)
      else mountPublicApp(App, { stylesReady, isCurrent, afterMount: options.afterMount })
    },
    (error: unknown) => {
      if (settled || !isCurrent()) return
      settled = true
      clearTimeout(timer)
      if (import.meta.env.DEV) console.error('Soda application module failed to load.', error)
      if (!options.onRecovery && isStaleChunkError(error) && attemptStaleChunkReload()) return
      // A rejected import may be cached, or its hash retired by a release. Only a
      // user-initiated reload can fetch a fresh document and the matching chunk URLs.
      if (options.onRecovery) options.onRecovery('application', retry)
      else showStartupRecovery('application')
    },
  )

  return () => {
    cancelled = true
    clearTimeout(timer)
  }
}
