import { useSyncExternalStore } from 'react'
import type { createBrowserRouter } from 'react-router-dom'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'

// Edge can suppress hit testing across the document while taking a native
// snapshot. Keep the route intent (including POP) but animate only the live
// workspace. Navigation, loading, history and persistent controls stay live.
export function useRouteViewTransition() {
  const reduced = useSyncExternalStore(subscribeMotionPreference, prefersReducedMotion, () => true)
  return !reduced && supportsWorkspaceTransition()
}

function supportsWorkspaceTransition() {
  return typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.animate === 'function'
}

const exitId = 'soda-route-exit'

export function cancelWorkspaceExit(frame: HTMLElement | null) {
  for (const animation of frame?.getAnimations?.() ?? []) {
    if (animation.id === exitId) animation.cancel()
  }
}

export function withWorkspaceTransitions(router: ReturnType<typeof createBrowserRouter>) {
  // Preserve the router's live getters without modifying its document.
  const workspace: typeof router = Object.create(router)
  workspace.subscribe = (notify) => {
    let stop: (() => void) | undefined
    const unsubscribe = router.subscribe((state, options) => {
      const { viewTransitionOpts, ...immediate } = options
      const frame =
        viewTransitionOpts && router.window?.document.querySelector<HTMLElement>('.f5v-page-frame')
      // Never pass a snapshot request to RouterProvider, even on interrupted loads.
      const superseded = Boolean(stop)
      stop?.()
      if (
        !frame?.animate ||
        superseded ||
        frame.ownerDocument.hidden ||
        prefersReducedMotion() ||
        state.navigation.state !== 'idle' ||
        state.errors ||
        viewTransitionOpts?.currentLocation.pathname === viewTransitionOpts?.nextLocation.pathname
      ) {
        notify(state, immediate)
        return
      }
      let exit: Animation
      try {
        exit = frame.animate([{ opacity: 1 }, { opacity: 0 }], {
          id: exitId,
          duration: 110,
          easing: 'ease-in',
          fill: 'forwards',
        })
      } catch {
        notify(state, immediate)
        return
      }
      const commit = () => {
        if (stop !== dispose) return
        dispose()
        if (router.state === state) notify(state, { ...immediate, flushSync: true })
      }
      // An interrupted animation or a backgrounded document must never strand navigation.
      const timer = window.setTimeout(commit, 175)
      const unwatch = subscribeMotionPreference(commit)
      const dispose = () => {
        stop = undefined
        window.clearTimeout(timer)
        unwatch()
        frame.ownerDocument.removeEventListener('visibilitychange', commit)
        exit.cancel()
      }
      stop = dispose
      frame.ownerDocument.addEventListener('visibilitychange', commit)
      void exit.finished.then(commit, commit)
    })
    return () => {
      stop?.()
      unsubscribe()
    }
  }
  const navigate = router.navigate
  type Destination = Parameters<typeof navigate>
  workspace.navigate = (to: number | Destination[0], options?: Destination[1]) => {
    if (typeof to === 'number') return navigate(to)
    const path = typeof to === 'string' ? to.split(/[?#]/, 1)[0] : to?.pathname
    if (
      options?.viewTransition === undefined &&
      !options?.replace &&
      !(options && 'formMethod' in options) &&
      path?.startsWith('/') &&
      !path.startsWith('//') &&
      path !== router.state.location.pathname &&
      supportsWorkspaceTransition() &&
      !prefersReducedMotion()
    ) {
      return navigate(to, { ...options, viewTransition: true })
    }
    return navigate(to, options)
  }
  return workspace
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void | Promise<void>) => {
    finished: Promise<void>
  }
}

export type ViewTransitionOptions = {
  /** Optional element or selector to focus once the transition settles for keyboard/SR continuity. */
  focusTarget?: HTMLElement | (() => HTMLElement | null) | null
}

function focusResolvedTarget(target: ViewTransitionOptions['focusTarget']) {
  if (!target) return
  const element = typeof target === 'function' ? target() : target
  element?.focus({ preventScroll: true })
}

/**
 * Progressive-enhancement wrapper around `document.startViewTransition()`.
 * Falls back synchronously when unsupported or when system reduced motion is enabled.
 */
export function runViewTransition(update: () => void, options: ViewTransitionOptions = {}): void {
  const doc = typeof document !== 'undefined' ? (document as ViewTransitionDocument) : undefined
  if (!doc || typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
    update()
    focusResolvedTarget(options.focusTarget)
    return
  }
  try {
    const transition = doc.startViewTransition(() => {
      update()
    })
    void transition.finished.finally(() => {
      focusResolvedTarget(options.focusTarget)
    })
  } catch {
    update()
    focusResolvedTarget(options.focusTarget)
  }
}
