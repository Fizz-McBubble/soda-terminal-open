import { useLayoutEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'
import { waapiMotion } from './waapiRuntime'

type LocationPillMotionOptions = {
  pillRef: RefObject<HTMLElement | null>
  iconRef: RefObject<HTMLElement | null>
  labelRef: RefObject<HTMLElement | null>
  ghostRef: RefObject<HTMLElement | null>
  title: string
  sectionIndex: number
  locale: string
}

const PILL_PROPERTIES = ['width'] as const
const COMPOSITOR_PROPERTIES = ['opacity', 'transform'] as const
const SPRING_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const EXIT_EASE = 'cubic-bezier(0.4, 0, 1, 1)'

/**
 * Animates topbar location-pill transitions without remounting any persistent shell DOM nodes:
 * - Liquid width morph inside the anchored `.f5v-location-slot` (0px radio drift on desktop)
 * - Direction-aware vertical tumbler handoff for title text + micro-pop for the section icon
 * - Fully interruptible via WAAPI cancellation and synchronous under `prefers-reduced-motion`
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

  useLayoutEffect(() => {
    const pill = pillRef.current
    const label = labelRef.current
    const ghost = ghostRef.current
    const iconGlyph = (iconRef.current?.firstElementChild as HTMLElement | null) ?? null
    if (!pill || !label) return

    const prevTitle = prevTitleRef.current
    const prevIndex = prevIndexRef.current
    const prevLocale = prevLocaleRef.current
    const prevWidth = prevWidthRef.current

    const titleChanged = prevTitle !== title
    const localeChanged = prevLocale !== locale
    const direction: 1 | -1 =
      sectionIndex >= 0 && prevIndex >= 0 && sectionIndex < prevIndex ? -1 : 1

    prevTitleRef.current = title
    prevIndexRef.current = sectionIndex
    prevLocaleRef.current = locale

    waapiMotion.cancel([pill], PILL_PROPERTIES)
    waapiMotion.cancel(
      [label, ...(ghost ? [ghost] : []), ...(iconGlyph ? [iconGlyph] : [])],
      COMPOSITOR_PROPERTIES,
    )
    if (ghost) {
      ghost.textContent = ''
      ghost.style.opacity = '0'
    }

    // Read the newly committed natural width after canceling any prior width animation.
    const nextWidth = pill.offsetWidth
    if (nextWidth > 0) prevWidthRef.current = nextWidth

    let ghostTimer: number | undefined
    if (titleChanged && !prefersReducedMotion()) {
      if (
        !localeChanged &&
        prevWidth !== null &&
        prevWidth > 0 &&
        nextWidth > 0 &&
        Math.abs(nextWidth - prevWidth) > 1
      ) {
        waapiMotion.fromTo(
          [pill],
          { width: `${prevWidth}px` },
          { width: `${nextWidth}px` },
          {
            durationMs: 280,
            easing: SPRING_EASE,
            ownedProperties: PILL_PROPERTIES,
          },
        )
      }

      if (ghost && prevTitle) {
        ghost.textContent = prevTitle
        ghost.style.opacity = '1'
        waapiMotion.fromTo(
          [ghost],
          { opacity: 0.92, transform: 'translate3d(0, 0, 0)' },
          { opacity: 0, transform: `translate3d(0, ${direction * -8}px, 0)` },
          {
            durationMs: 165,
            easing: EXIT_EASE,
            ownedProperties: COMPOSITOR_PROPERTIES,
          },
        )
        ghostTimer = window.setTimeout(() => {
          ghost.textContent = ''
          ghost.style.opacity = '0'
        }, 175)
      }

      waapiMotion.fromTo(
        [label],
        { opacity: 0, transform: `translate3d(0, ${direction * 8}px, 0)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        {
          durationMs: 240,
          easing: SPRING_EASE,
          ownedProperties: COMPOSITOR_PROPERTIES,
        },
      )

      if (iconGlyph) {
        waapiMotion.fromTo(
          [iconGlyph],
          { opacity: 0.35, transform: `translate3d(0, ${direction * 4}px, 0) scale(0.84)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          {
            durationMs: 220,
            easing: SPRING_EASE,
            ownedProperties: COMPOSITOR_PROPERTIES,
          },
        )
      }
    }

    const unsubscribe = subscribeMotionPreference(() => {
      if (prefersReducedMotion()) {
        waapiMotion.cancel([pill], PILL_PROPERTIES)
        waapiMotion.cancel(
          [label, ...(ghost ? [ghost] : []), ...(iconGlyph ? [iconGlyph] : [])],
          COMPOSITOR_PROPERTIES,
        )
        if (ghost) {
          ghost.textContent = ''
          ghost.style.opacity = '0'
        }
      }
    })

    return () => {
      if (ghostTimer !== undefined) window.clearTimeout(ghostTimer)
      unsubscribe()
    }
  }, [pillRef, iconRef, labelRef, ghostRef, title, sectionIndex, locale])
}
