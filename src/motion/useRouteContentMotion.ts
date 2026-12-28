import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'
import { cancelWorkspaceExit } from './viewTransition'
import { waapiMotion } from './waapiRuntime'

const loadingSelector = '[data-route-content-loading]'
const pendingFeedbackMs = 250
const properties = ['opacity'] as const
// Follow the reading order of the mounted page, never individual grid items.
// Large panels only gain opacity. Their scroll owners and fixed menus stay put.
const movingParts = [
  '.workbench-empty-state > :is(h1,p,.workbench-empty-state__actions)',
  '.scanner-workbench__method h3',
  '.ad-golden .page-heading h1',
  '.ad-golden .agent-identity h1',
  '.ad-golden #comparison-discs-title',
  '.f5v-box-analysis-entry__heading h1',
  '.optimizer-plan__team-heading h1',
  '.team-execution__heading h1',
  '.warehouse-workbench__title-line > :is(h1,p)',
  '.help-privacy__header > :is(h1,p)',
  '.workspace .section-head h1',
].join(',')
const panelParts = [
  '.scheduled-before-import',
  '.scanner-workbench__target',
  '.asset-capture-risk',
  '.scanner-workbench__acquisition',
  '.asset-capture-methods',
  '.r6-golden .filterbar',
  '.r6-golden .object-grid',
  '.r6-golden .editor',
  '.account-overview > *',
  '.ad-golden .catalog-tools',
  '.ad-golden .agent-grid',
  '.ad-golden .next-panel',
  '.ad-golden .current-overview',
  '.ad-golden .loadout-recommendations',
  '.ad-golden .comparison-workbench > *',
  '.f5v-box-analysis-entry__action-block',
  '.f5v-box-analysis-entry__content > .scheduled-card',
  '.f5v-box-analysis-entry__saved-plans',
  '.optimizer-plan__team-actions',
  '.team-execution__member-strip',
  '.team-execution__loadout-heading',
  '.warehouse-action-controls',
  '.warehouse-action-list',
  '.warehouse-action-drawer',
  '.help-privacy__topics',
  '.help-privacy__section',
].join(',')

export function routeParts(frame: HTMLElement) {
  const parts: HTMLElement[] = []
  for (const section of frame.querySelectorAll<HTMLElement>(movingParts + ',' + panelParts)) {
    if (parts.some((parent) => parent.contains(section)) || !section.getClientRects().length)
      continue
    parts.push(section)
    if (parts.length === 4) break
  }
  if (!parts.length) {
    const heading = frame.querySelector<HTMLElement>('h1, .page-heading, h2')
    if (heading) parts.push(heading)
  }
  return parts
}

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
      cancelWorkspaceExit(frameRef.current)
    }
  }, [accountId, frameRef])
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
      // Arm before paint so a ready destination cannot flash for one frame.
      if (
        pathname !== '/' &&
        pathname !== lastReadyPath.current &&
        !document.hidden &&
        !prefersReducedMotion()
      ) {
        frame?.setAttribute('data-route-hold', '')
        window.clearTimeout(holdTimer)
        holdTimer = window.setTimeout(releaseHold, pendingFeedbackMs)
      }
      if (typeof requestAnimationFrame === 'function') firstFrame = requestAnimationFrame(reveal)
      else reveal()
    }

    function reveal() {
      if (!frame) return
      // Another lazy boundary can mount between the first loader leaving and paint.
      if (frame.querySelector(loadingSelector)) {
        releaseHold()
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
      arriving = routeParts(frame)
      const enterMs = routeDurationMs(style.getPropertyValue('--soda-motion-enter') || '360ms')
      const spring = style.getPropertyValue('--soda-ease-spring').trim() || easing
      arriving.forEach((section, index) => {
        const move = !section.matches(panelParts)
        waapiMotion.fromTo(
          [section],
          move ? { opacity: 0, translate: '0 9px' } : { opacity: 0 },
          move ? { opacity: 1, translate: '0 0' } : { opacity: 1 },
          {
            durationMs: enterMs,
            delayMs: index * 60,
            startOnPaint: true,
            easing: move ? spring : easing,
          },
        )
      })
      waapiMotion.fromTo(
        [frame],
        { opacity: 0 },
        { opacity: 1 },
        {
          durationMs: durationMs * 0.6,
          easing,
          startOnPaint: true,
          ownedProperties: properties,
        },
      )
    }

    if (frame.querySelector(loadingSelector)) {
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
