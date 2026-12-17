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

const PILL_SPRING_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const SPRING_EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'
const EXIT_EASE = 'cubic-bezier(0.4, 0, 1, 1)'

function cancelAnimation(animation: Animation | null | undefined) {
  if (!animation) return
  try {
    animation.cancel()
  } catch {
    // Already finished or detached.
  }
}

/**
 * Zero-reflow 120fps GPU topbar location-pill motion without remounting persistent shell DOM nodes:
 * - Animates ONLY compositor-thread `transform` and `opacity` (never layout `width` or software `filter: blur`)
 *   so switching into heavy routes (/assets, /development, /loadouts/team) never stutters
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

    const active = activeAnimationsRef.current
    cancelAnimation(active.pill)
    cancelAnimation(active.ghost)
    cancelAnimation(active.label)
    cancelAnimation(active.icon)
    activeAnimationsRef.current = {}

    if (ghost) {
      ghost.textContent = ''
    }

    if (titleChanged && !prefersReducedMotion() && typeof pill.animate === 'function') {
      if (!localeChanged) {
        // Pure GPU micro-spring (zero layout width animation, zero main-thread reflow)
        const pillAnim = pill.animate(
          [
            { transform: 'translate3d(0, 0, 0) scale(0.972)', opacity: 0.94 },
            { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
          ],
          {
            duration: 180,
            easing: PILL_SPRING_EASE,
            fill: 'none',
          },
        )
        activeAnimationsRef.current.pill = pillAnim
        pillAnim.onfinish = () => {
          if (activeAnimationsRef.current.pill === pillAnim) {
            activeAnimationsRef.current.pill = null
          }
        }
      }

      if (ghost && prevTitle && typeof ghost.animate === 'function') {
        ghost.textContent = prevTitle
        const ghostAnim = ghost.animate(
          [
            { opacity: 0.85, transform: 'translate3d(0, 0, 0)' },
            { opacity: 0, transform: `translate3d(0, ${direction * -7}px, 0)` },
          ],
          {
            duration: 105,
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
        const labelAnim = label.animate(
          [
            { opacity: 0, transform: `translate3d(0, ${direction * 7}px, 0)` },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: 190,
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
            { opacity: 0.45, transform: 'scale(0.84)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          {
            duration: 180,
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
