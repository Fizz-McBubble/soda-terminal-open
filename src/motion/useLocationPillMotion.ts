import { useLayoutEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'

type LocationPillMotionOptions = {
  pillRef: RefObject<HTMLElement | null>
  iconRef: RefObject<HTMLElement | null>
  labelRef: RefObject<HTMLElement | null>
  ghostRef: RefObject<HTMLElement | null>
  title: string
  sectionIndex: number
  locale: string
}

const PILL_SPRING_EASE = 'cubic-bezier(0.22, 1.06, 0.36, 1)'
const SPRING_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'
const EXIT_EASE = 'cubic-bezier(0.4, 0, 1, 1)'

function readExactWidth(element: HTMLElement): number {
  const computed = Number.parseFloat(window.getComputedStyle(element).width)
  if (Number.isFinite(computed) && computed > 0) return computed
  return element.offsetWidth
}

function cancelAnimation(animation: Animation | null | undefined) {
  if (!animation) return
  try {
    animation.cancel()
  } catch {
    // Already finished or detached.
  }
}

/**
 * Silky 60fps topbar location-pill motion without remounting persistent shell DOM nodes:
 * - Captures exact sub-pixel live width before cancelling so mid-flight redirects never jump
 * - Keeps `.f5v-location__ghost` at CSS `opacity: 0` base so WAAPI exit never 1-frame flashes
 * - Staggers incoming title with `fill: 'backwards'` so old and new labels never overlap/flicker
 * - Fully interruptible and synchronous under `prefers-reduced-motion`
 */
export function useLocationPillMotion({
  pillRef,
  iconRef,
  labelRef,
  ghostRef,
  title,
  sectionIndex,
  locale,
}: LocationPillMotionOptions) {
  const prevWidthRef = useRef<number | null>(null)
  const prevTitleRef = useRef(title)
  const prevIndexRef = useRef(sectionIndex)
  const prevLocaleRef = useRef(locale)
  const activeAnimationsRef = useRef<{
    pill?: Animation | null
    ghost?: Animation | null
    label?: Animation | null
    icon?: Animation | null
  }>({})

  useLayoutEffect(() => {
    const pill = pillRef.current
    const label = labelRef.current
    const ghost = ghostRef.current
    const iconGlyph = (iconRef.current?.firstElementChild as HTMLElement | null) ?? null
    if (!pill || !label) return

    const prevTitle = prevTitleRef.current
    const prevIndex = prevIndexRef.current
    const prevLocale = prevLocaleRef.current

    const titleChanged = prevTitle !== title
    const localeChanged = prevLocale !== locale
    const direction: 1 | -1 =
      sectionIndex >= 0 && prevIndex >= 0 && sectionIndex < prevIndex ? -1 : 1

    prevTitleRef.current = title
    prevIndexRef.current = sectionIndex
    prevLocaleRef.current = locale

    // Capture exact visual width BEFORE canceling any in-flight pill morph so rapid clicks
    // smoothly redirect from the current visual width instead of snapping.
    const active = activeAnimationsRef.current
    const computedLive =
      active.pill?.playState === 'running'
        ? Number.parseFloat(window.getComputedStyle(pill).width)
        : Number.NaN
    const liveVisualWidth =
      Number.isFinite(computedLive) && computedLive > 0 ? computedLive : prevWidthRef.current

    cancelAnimation(active.pill)
    cancelAnimation(active.ghost)
    cancelAnimation(active.label)
    cancelAnimation(active.icon)
    activeAnimationsRef.current = {}

    if (ghost) {
      ghost.textContent = ''
    }

    // Measure the newly committed natural sub-pixel width after canceling prior width WAAPI.
    const nextWidth = readExactWidth(pill)
    if (nextWidth > 0) prevWidthRef.current = nextWidth

    if (titleChanged && !prefersReducedMotion() && typeof pill.animate === 'function') {
      const fromWidth = liveVisualWidth ?? prevWidthRef.current
      if (
        !localeChanged &&
        fromWidth !== null &&
        fromWidth > 0 &&
        nextWidth > 0 &&
        Math.abs(nextWidth - fromWidth) > 0.5
      ) {
        const pillAnim = pill.animate([{ width: `${fromWidth}px` }, { width: `${nextWidth}px` }], {
          duration: 360,
          easing: PILL_SPRING_EASE,
          fill: 'none',
        })
        activeAnimationsRef.current.pill = pillAnim
        pillAnim.onfinish = () => {
          if (activeAnimationsRef.current.pill === pillAnim) {
            activeAnimationsRef.current.pill = null
          }
        }
      }

      if (ghost && prevTitle && typeof ghost.animate === 'function') {
        ghost.textContent = prevTitle
        // CSS keeps `.f5v-location__ghost` at `opacity: 0`; never set inline `opacity: 1`
        // so completion drops cleanly to 0 on the compositor with zero 1-frame flash.
        const ghostAnim = ghost.animate(
          [
            { opacity: 0.88, filter: 'blur(0px)', transform: 'translate3d(0, 0, 0)' },
            { opacity: 0, filter: 'blur(2.5px)', transform: `translate3d(0, ${direction * -9}px, 0)` },
          ],
          {
            duration: 130,
            easing: EXIT_EASE,
            fill: 'none',
          },
        )
        activeAnimationsRef.current.ghost = ghostAnim
        const clearGhost = () => {
          if (activeAnimationsRef.current.ghost === ghostAnim) {
            activeAnimationsRef.current.ghost = null
            ghost.textContent = ''
          }
        }
        ghostAnim.onfinish = clearGhost
        ghostAnim.oncancel = clearGhost
      }

      if (typeof label.animate === 'function') {
        // `delay: 32` + `fill: 'backwards'` holds the incoming label invisible during the
        // outgoing ghost's takeoff so the two titles never collide or flicker on frame 0.
        const labelAnim = label.animate(
          [
            { opacity: 0, filter: 'blur(2.5px)', transform: `translate3d(0, ${direction * 9}px, 0)` },
            { opacity: 1, filter: 'blur(0px)', transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: 260,
            delay: 24,
            easing: SPRING_EASE,
            fill: 'backwards',
          },
        )
        activeAnimationsRef.current.label = labelAnim
        labelAnim.onfinish = () => {
          if (activeAnimationsRef.current.label === labelAnim) {
            activeAnimationsRef.current.label = null
          }
        }
      }

      if (iconGlyph && typeof iconGlyph.animate === 'function') {
        const iconAnim = iconGlyph.animate(
          [
            {
              opacity: 0.35,
              transform: `translate3d(0, ${direction * 4}px, 0) scale(0.76) rotate(${direction * -10}deg)`,
            },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' },
          ],
          {
            duration: 260,
            easing: PILL_SPRING_EASE,
            fill: 'backwards',
          },
        )
        activeAnimationsRef.current.icon = iconAnim
        iconAnim.onfinish = () => {
          if (activeAnimationsRef.current.icon === iconAnim) {
            activeAnimationsRef.current.icon = null
          }
        }
      }
    }

    const unsubscribe = subscribeMotionPreference(() => {
      if (prefersReducedMotion()) {
        const running = activeAnimationsRef.current
        cancelAnimation(running.pill)
        cancelAnimation(running.ghost)
        cancelAnimation(running.label)
        cancelAnimation(running.icon)
        activeAnimationsRef.current = {}
        if (ghost) ghost.textContent = ''
      }
    })

    return () => {
      unsubscribe()
    }
  }, [pillRef, iconRef, labelRef, ghostRef, title, sectionIndex, locale])
}
