import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'
import { waapiMotion } from './waapiRuntime'

const loadingSelector = '[data-route-content-loading]'
const pendingFeedbackMs = 250
const properties = ['opacity'] as const
// Only the section titles and captions move. Scroll owners, popover anchors and result
// grids retain their geometry. The route key includes asset tabs, never filter edits.
const arrivals = [
  '.r6-golden .section-head h1',
  '.r6-golden .section-head h1 + p',
  '.optimizer-plan__team-heading h1',
  '.workbench-empty-state h1',
  '.scanner-workbench__method h3:first-of-type',
  '.workspace .section-head h1',
  '.ad-golden .page-heading h1',
  '.ad-golden .agent-identity h1',
  '.ad-golden .comparison-heading h1',
  '.ad-golden #comparison-discs-title',
  '.ad-golden .next-panel h2:first-of-type',
  '.f5v-box-analysis-entry__heading h1',
  '.team-execution__heading h1',
  '.warehouse-workbench__heading h1',
  '.warehouse-workbench__title-line h1 + p',
  '.help-privacy__intro h1',
  '.help-privacy__section-heading h2',
].join(',')

// A production CSS minifier may rewrite 260ms as .26s. WAAPI only accepts ms.
export function routeDurationMs(token: string) {
  const value = token.trim()
  const duration = Number.parseFloat(value)
  if (!Number.isFinite(duration) || duration < 0) return 260
  return value.endsWith('ms') ? duration : value.endsWith('s') ? duration * 1000 : 260
}

/** Wait for the page's own loading surface to leave before revealing its content. */
export function useRouteContentMotion(
  frameRef: RefObject<HTMLElement | null>,
  pathname: string,
  pending: boolean,
  signalRef: RefObject<HTMLElement | null>,
  accountId?: string | null,
) {
  const lastReadyPath = useRef<string | null>(null)
  const previousAccount = useRef(accountId)
  useLayoutEffect(() => {
    if (previousAccount.current !== accountId) {
      previousAccount.current = accountId
      document.activeViewTransition?.skipTransition()
    }
  }, [accountId])
  // A router transition and the destination's own loader share one waiting period.
  const [waitingFor, setWaitingFor] = useState<string | null>(null)
  const [pendingVisible, setPendingVisible] = useState(false)
  const routePending = pending || waitingFor !== null
  const attachFrame = useCallback(
    (frame: HTMLElement | null) => {
      frameRef.current = frame
      if (frame) setWaitingFor(pending || frame.querySelector(loadingSelector) ? pathname : null)
    },
    [frameRef, pathname, pending],
  )
  useEffect(() => {
    if (!routePending) return
    const timer = window.setTimeout(() => setPendingVisible(true), pendingFeedbackMs)
    return () => {
      window.clearTimeout(timer)
      setPendingVisible(false)
    }
  }, [routePending])

  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame || pending) return
    const signal = frame.parentElement?.querySelector<HTMLElement>(
      ':scope > .f5v-route-track > .f5v-route-signal',
    )
    const wave = signalRef.current?.querySelector<HTMLElement>('.f5v-terminal-wave')
    let arriving: HTMLElement[] = []
    let firstFrame: number | undefined
    let observer: MutationObserver | undefined
    let holdTimer: number | undefined

    function releaseHold() {
      window.clearTimeout(holdTimer)
      frame?.removeAttribute('data-route-hold')
    }

    function waitForContent() {
      if (!frame) return
      observer ??= new MutationObserver(() => {
        if (!frame.querySelector(loadingSelector)) scheduleReveal()
      })
      observer.observe(frame, {
        childList: true,
        subtree: true,
        attributeFilter: ['data-route-content-loading'],
      })
    }

    function scheduleReveal() {
      observer?.disconnect()
      if (typeof requestAnimationFrame === 'function') firstFrame = requestAnimationFrame(reveal)
      else reveal()
    }

    function reveal() {
      if (!frame) return
      // Another lazy boundary can mount between the first loader leaving and paint.
      if (frame.querySelector(loadingSelector)) {
        setWaitingFor(pathname)
        waitForContent()
        return
      }
      releaseHold()
      setWaitingFor(null)
      const previousPath = lastReadyPath.current
      lastReadyPath.current = pathname
      // The home scene owns its staged entrance. Other direct entries use the same light transition as navigation.
      if (
        pathname === '/' ||
        previousPath === pathname ||
        document.hidden ||
        prefersReducedMotion()
      ) {
        return
      }

      const style = getComputedStyle(frame)
      const durationMs = routeDurationMs(style.getPropertyValue('--soda-motion-route'))
      if (durationMs === 0) return
      const easing = style.getPropertyValue('--soda-ease-out').trim() || undefined
      // The light travels along the seam. The scroll owner, focused field and popovers stay put.
      if (signal) {
        waapiMotion.fromTo(
          [signal],
          { transform: 'translate3d(-100%,0,0)', opacity: 1 },
          { transform: 'translate3d(195%,0,0)', opacity: 0 },
          { durationMs: durationMs + 100, easing, ownedProperties: ['transform', 'opacity'] },
        )
      }
      // Keep the playhead aligned with the seek control while the wave responds to navigation.
      if (wave) {
        waapiMotion.fromTo(
          [wave],
          { scale: '1 1.16' },
          { scale: '1 1' },
          { durationMs: durationMs + 115, easing, ownedProperties: ['scale'] },
        )
      }
      arriving = Array.from(frame.querySelectorAll<HTMLElement>(arrivals)).slice(0, 3)
      if (!arriving.length) {
        const heading = frame.querySelector<HTMLElement>('h1, .page-heading, h2')
        if (heading) arriving.push(heading)
      }
      if (arriving.length)
        waapiMotion.fromTo(
          arriving,
          { translate: '0 10px' },
          { translate: '0 0' },
          {
            durationMs: durationMs + 110,
            staggerTotalMs: 48,
            startOnPaint: true,
            easing: style.getPropertyValue('--soda-ease-spring').trim() || easing,
          },
        )
      // During a native route transition the workspace already cross-fades.
      // Direct loads and late content keep one light reveal, including headings.
      if (style.viewTransitionName === 'soda-workspace') return
      waapiMotion.fromTo(
        [frame],
        { opacity: 0.48 },
        { opacity: 1 },
        {
          durationMs,
          easing,
          startOnPaint: true,
          ownedProperties: properties,
        },
      )
    }

    if (frame.querySelector(loadingSelector)) {
      // A slow module can already have the progress track visible when its
      // own local read starts. Bound the snapshot from this commit, leaving
      // that track, visible loading UI and errors independent of the hold.
      if (
        !prefersReducedMotion() &&
        getComputedStyle(frame).viewTransitionName === 'soda-workspace'
      ) {
        frame.setAttribute('data-route-hold', '')
        holdTimer = window.setTimeout(releaseHold, pendingFeedbackMs)
      }
      waitForContent()
    } else scheduleReveal()
    const clear = () => {
      releaseHold()
      waapiMotion.cancel(arriving)
      waapiMotion.cancel([frame], properties)
      if (wave) waapiMotion.cancel([wave], ['scale'])
      if (signal) waapiMotion.cancel([signal], ['transform', 'opacity'])
    }
    const unsubscribe = subscribeMotionPreference(() => {
      if (prefersReducedMotion()) clear()
    })
    return () => {
      observer?.disconnect()
      if (firstFrame !== undefined) cancelAnimationFrame(firstFrame)
      unsubscribe()
      clear()
    }
  }, [frameRef, pathname, pending, signalRef])

  return { attachFrame, routePending, showPendingTrack: routePending && pendingVisible }
}
