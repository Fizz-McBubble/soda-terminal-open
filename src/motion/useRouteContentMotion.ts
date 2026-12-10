import { useLayoutEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'
import { waapiMotion } from './waapiRuntime'

const loadingSelector = '[data-route-content-loading]'
const properties = ['opacity', 'visibility'] as const

/** Wait for the page's own loading surface to leave before revealing its content. */
export function useRouteContentMotion(
  scope: RefObject<HTMLElement | null>,
  pathname: string,
  pending: boolean,
) {
  const lastReadyPath = useRef<string | null>(null)
  useLayoutEffect(() => {
    const frame = scope.current
    if (!frame || pending) return
    let observedLoading = Boolean(frame.querySelector(loadingSelector))
    const observer = new MutationObserver(reveal)
    function reveal() {
      if (!frame) return
      if (frame.querySelector(loadingSelector)) {
        observedLoading = true
        return
      }
      observer.disconnect()
      if (lastReadyPath.current !== pathname || observedLoading) {
        const shouldAnimate = lastReadyPath.current !== null || observedLoading
        lastReadyPath.current = pathname
        observedLoading = false
        if (shouldAnimate && !prefersReducedMotion()) {
          waapiMotion.fromTo(
            [frame],
            { opacity: 0.88 },
            { opacity: 1 },
            {
              durationMs: 200,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              ownedProperties: properties,
            },
          )
        }
      }
    }
    observer.observe(frame, { childList: true, subtree: true })
    reveal()
    const clear = () => waapiMotion.cancel([frame], properties)
    const unsubscribe = subscribeMotionPreference(() => {
      if (prefersReducedMotion()) clear()
    })
    return () => {
      observer.disconnect()
      unsubscribe()
      clear()
    }
  }, [scope, pathname, pending])
}
