import { useSyncExternalStore } from 'react'
import type { createBrowserRouter } from 'react-router-dom'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'

// React Router captures the outgoing page after its loaders resolve. Only opt in
// where CSS can isolate that capture to the workspace and leave the shell live.
export function useRouteViewTransition() {
  const reduced = useSyncExternalStore(subscribeMotionPreference, prefersReducedMotion, () => true)
  return !reduced && supportsWorkspaceTransition()
}

function supportsWorkspaceTransition() {
  return (
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    window.CSS?.supports?.('selector(:active-view-transition)') === true
  )
}

// Link and useNavigate share the data router. Set the same default for detail
// links and callback buttons without intercepting clicks, loaders or history.
export function withWorkspaceTransitions(router: ReturnType<typeof createBrowserRouter>) {
  // Keep the original router and browser untouched. RouterProvider reads the
  // current state through getters, so a spread copy would freeze navigation.
  const workspace: typeof router = Object.create(router)
  const owner = router.window
  if (typeof owner?.document.startViewTransition === 'function') {
    // Keep loaders concurrent. Only commit the completed destination synchronously
    // inside the native update, so painting never waits for a superseded location key.
    workspace.subscribe = (notify) =>
      router.subscribe((state, options) =>
        notify(state, options.viewTransitionOpts ? { ...options, flushSync: true } : options),
      )

    // RouterProvider follows finished, but cancelling before the first frame
    // also rejects ready. Observe that promise at creation, even for two clicks
    // in the same frame. Update errors still propagate through finished.
    const startViewTransition: Document['startViewTransition'] = (update) => {
      // Even a skipped capture runs its callback. A second click, redirect or POP
      // may already have published newer state while Edge was capturing the old view.
      const destination = router.state
      const transition = owner.document.startViewTransition(
        typeof update === 'function'
          ? () => {
              if (router.state === destination) return update()
            }
          : update,
      )
      void transition.ready.catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
      })
      return transition
    }
    const providerDocument = Object.create(owner.document, {
      startViewTransition: { value: startViewTransition },
    })
    const providerWindow = Object.create(owner, { document: { value: providerDocument } })
    Object.defineProperty(workspace, 'window', { value: providerWindow })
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
export function runViewTransition(
  update: () => void,
  options: ViewTransitionOptions = {},
): void {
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
