import { useLayoutEffect, useRef, type RefObject } from 'react'
import { waapiMotion } from './waapiRuntime'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'

export type SlidingIndicatorAxis = 'vertical' | 'horizontal' | 'both'
/** Selection frames only move between cards. Each card paints its own resting outline. */
export type SlidingIndicatorPlacement = 'fill' | 'bottom-edge' | 'selection'

type SlidingIndicatorOptions = {
  containerRef: RefObject<HTMLElement | null>
  indicatorRef: RefObject<HTMLElement | null>
  activeSelector: string
  activeKey: string | number | null | undefined
  /** A filter, sort or page can reposition the same choice without a resize. */
  layoutKey?: string | number
  axis?: SlidingIndicatorAxis
  placement?: SlidingIndicatorPlacement
  enabled?: boolean
  /** Measure the active item in the browser's pre-paint resize delivery instead of the React commit. */
  measureAfterLayout?: boolean
}

type RectBox = {
  left: number
  top: number
  width: number
  height: number
}

const SLIDE_PROPERTIES = ['transform'] as const
const SLIDE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

/**
 * Measures target coordinates in the container's CSS layout space.
 * Uses offsetLeft/offsetTop/offsetWidth/offsetHeight so CSS `zoom` (e.g. `--soda-ui-scale`)
 * never skews indicator positioning relative to `style.left/top/width/height`.
 * Falls back to getBoundingClientRect() only in non-layout environments (e.g. JSDOM tests).
 */
function measureRelativeBox(container: HTMLElement, target: HTMLElement): RectBox | null {
  if (target.offsetWidth > 0 || target.offsetHeight > 0) {
    let left = 0
    let top = 0
    let node: HTMLElement | null = target
    let reachedContainer = false
    while (node && node !== container) {
      left += node.offsetLeft
      top += node.offsetTop
      const parent = node.offsetParent as HTMLElement | null
      if (parent && parent !== container) {
        left += parent.clientLeft
        top += parent.clientTop
      }
      if (parent === container) {
        reachedContainer = true
        break
      }
      node = parent
    }
    if (reachedContainer) {
      return {
        left,
        top,
        width: target.offsetWidth,
        height: target.offsetHeight,
      }
    }
  }

  const containerRect = container.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  if (targetRect.width <= 0 && targetRect.height <= 0) return null
  const scaleX = container.offsetWidth > 0 ? containerRect.width / container.offsetWidth : 1
  const scaleY = container.offsetHeight > 0 ? containerRect.height / container.offsetHeight : 1
  const safeScaleX = Number.isFinite(scaleX) && scaleX > 0 ? scaleX : 1
  const safeScaleY = Number.isFinite(scaleY) && scaleY > 0 ? scaleY : 1
  return {
    left: (targetRect.left - containerRect.left) / safeScaleX + container.scrollLeft,
    top: (targetRect.top - containerRect.top) / safeScaleY + container.scrollTop,
    width: targetRect.width / safeScaleX,
    height: targetRect.height / safeScaleY,
  }
}

function applyIndicatorGeometry(
  indicator: HTMLElement,
  box: RectBox | null,
  axis: SlidingIndicatorAxis,
  placement: SlidingIndicatorPlacement,
) {
  if (!box) {
    indicator.dataset.indicatorVisible = 'false'
    return
  }
  indicator.dataset.indicatorVisible = 'true'
  if (placement === 'bottom-edge') {
    indicator.style.left = `${Math.round(box.left)}px`
    indicator.style.top = `${Math.round(box.top + box.height - 3)}px`
    indicator.style.width = `${Math.round(box.width)}px`
    return
  }
  if (axis === 'vertical') {
    indicator.style.top = `${Math.round(box.top)}px`
    indicator.style.height = `${Math.round(box.height)}px`
    return
  }
  if (axis === 'horizontal') {
    indicator.style.left = `${Math.round(box.left)}px`
    indicator.style.width = `${Math.round(box.width)}px`
    return
  }
  indicator.style.left = `${Math.round(box.left)}px`
  indicator.style.top = `${Math.round(box.top)}px`
  indicator.style.width = `${Math.round(box.width)}px`
  indicator.style.height = `${Math.round(box.height)}px`
}

function animateSlide(
  indicator: HTMLElement,
  prevBox: RectBox,
  nextBox: RectBox,
  axis: SlidingIndicatorAxis,
  placement: SlidingIndicatorPlacement,
) {
  const dx = axis === 'vertical' ? 0 : prevBox.left - nextBox.left
  const dy =
    placement === 'bottom-edge'
      ? prevBox.top + prevBox.height - (nextBox.top + nextBox.height)
      : axis === 'horizontal'
        ? 0
        : prevBox.top - nextBox.top
  const sx =
    axis === 'vertical' || nextBox.width <= 0 ? 1 : Math.max(0.25, prevBox.width / nextBox.width)
  const sy =
    placement === 'bottom-edge' || axis === 'horizontal' || nextBox.height <= 0
      ? 1
      : Math.max(0.25, prevBox.height / nextBox.height)

  if (
    Math.abs(dx) > 0.5 ||
    Math.abs(dy) > 0.5 ||
    Math.abs(sx - 1) > 0.02 ||
    Math.abs(sy - 1) > 0.02
  ) {
    indicator.style.transformOrigin = 'left top'
    const transient = placement === 'selection'
    waapiMotion.fromTo(
      [indicator],
      {
        transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
        ...(transient && { opacity: 1 }),
      },
      {
        transform: 'translate3d(0, 0, 0) scale(1, 1)',
        ...(transient && { opacity: 0 }),
      },
      {
        durationMs: 260,
        easing: SLIDE_EASING,
        ownedProperties: SLIDE_PROPERTIES,
      },
    )
  }
}

/**
 * FLIP-based WAAPI sliding indicator connecting two already-committed active states.
 * Commits CSS geometry before paint, then animates only transform and optional opacity.
 */
export function useSlidingIndicator({
  containerRef,
  indicatorRef,
  activeSelector,
  activeKey,
  layoutKey,
  axis = 'horizontal',
  placement = 'fill',
  enabled = true,
  measureAfterLayout = false,
}: SlidingIndicatorOptions) {
  const previousBoxRef = useRef<RectBox | null>(null)
  const previousKeyRef = useRef<string | number | null | undefined>(undefined)

  useLayoutEffect(() => {
    const container = containerRef.current
    const indicator = indicatorRef.current
    if (!container || !indicator) return

    let disposed = false
    let initial = true
    const sync = () => {
      if (disposed) return
      const target = container.querySelector<HTMLElement>(activeSelector)
      const nextBox = target ? measureRelativeBox(container, target) : null
      const prevBox = previousBoxRef.current
      // The first resize delivery may repeat the committed box. Keep an active slide alive.
      if (
        !initial &&
        prevBox?.left === nextBox?.left &&
        prevBox?.top === nextBox?.top &&
        prevBox?.width === nextBox?.width &&
        prevBox?.height === nextBox?.height
      )
        return

      const keyChanged =
        previousKeyRef.current !== undefined && previousKeyRef.current !== activeKey
      initial = false
      waapiMotion.cancel([indicator], SLIDE_PROPERTIES)
      applyIndicatorGeometry(indicator, nextBox, axis, placement)
      previousBoxRef.current = nextBox
      previousKeyRef.current = activeKey
      if (enabled && keyChanged && prevBox && nextBox && !prefersReducedMotion()) {
        animateSlide(indicator, prevBox, nextBox, axis, placement)
      }
    }

    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null
    const activeElement = container.querySelector<HTMLElement>(activeSelector)
    resizeObserver?.observe(container)
    if (activeElement) resizeObserver?.observe(activeElement)

    // Each new subscription receives the laid-out geometry, including on a route change.
    // Missing targets still need to hide the old marker immediately.
    let rafId: number | null = null
    if (!measureAfterLayout || !resizeObserver || !activeElement) {
      sync()
      if (!previousBoxRef.current && typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(sync)
      }
    }

    const unsubscribe = subscribeMotionPreference(() => {
      if (prefersReducedMotion()) {
        waapiMotion.cancel([indicator], SLIDE_PROPERTIES)
      }
    })

    return () => {
      disposed = true
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId)
      }
      resizeObserver?.disconnect()
      unsubscribe()
      waapiMotion.cancel([indicator], SLIDE_PROPERTIES)
    }
  }, [
    containerRef,
    indicatorRef,
    activeSelector,
    activeKey,
    layoutKey,
    axis,
    placement,
    enabled,
    measureAfterLayout,
  ])
}
