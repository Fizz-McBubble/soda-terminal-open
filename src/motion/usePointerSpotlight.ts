import { useEffect, type RefObject } from 'react'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'

/** Use one pointer listener per scope and write local coordinates once per frame. */
export function usePointerSpotlight(
  ref: RefObject<HTMLElement | null>,
  selector?: string,
  lightSelector?: string,
) {
  useEffect(() => {
    const scope = ref.current
    if (!scope) return
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)')
    if (!fine) return
    let frame = 0
    let x = 0
    let y = 0
    let active: HTMLElement | null = null
    let next: HTMLElement | null = null
    const reset = () => {
      if (!active) return
      delete active.dataset.spotlightActive
      active.style.removeProperty('--spot-x')
      active.style.removeProperty('--spot-y')
      active.style.removeProperty('--spot-nx')
      active.style.removeProperty('--spot-ny')
      active = null
    }
    function clear() {
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
      next = null
      reset()
    }
    function draw() {
      frame = 0
      if (next !== active) reset()
      if (!next || !scope?.contains(next) || !next.isConnected) return reset()
      const rect = next.getBoundingClientRect()
      if (!rect.width || !rect.height) return reset()
      active = next
      // Parallax follows the entire card. A reflection clipped to the portrait
      // needs its own local origin and size, including at fractional zoom.
      const light = lightSelector
        ? next.querySelector(lightSelector)?.getBoundingClientRect()
        : null
      const rx = Math.min(1, Math.max(0, (x - rect.left) / rect.width))
      const ry = Math.min(1, Math.max(0, (y - rect.top) / rect.height))
      const lx = light?.width ? (x - light.left) / light.width : rx
      const ly = light?.height ? (y - light.top) / light.height : ry
      active.style.setProperty('--spot-x', (100 * lx).toFixed(1) + '%')
      active.style.setProperty('--spot-y', (100 * ly).toFixed(1) + '%')
      active.style.setProperty('--spot-nx', ((rx - 0.5) * 2).toFixed(3))
      active.style.setProperty('--spot-ny', ((ry - 0.5) * 2).toFixed(3))
      if (!active.dataset.spotlightActive) active.dataset.spotlightActive = 'true'
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse' || !fine?.matches || prefersReducedMotion()) return
      next = selector
        ? event.target instanceof Element
          ? event.target.closest<HTMLElement>(selector)
          : null
        : scope
      if (!next && !active) return
      x = event.clientX
      y = event.clientY
      if (!frame) frame = window.requestAnimationFrame(draw)
    }
    const unsubscribe = subscribeMotionPreference(clear)
    scope.addEventListener('pointermove', move, { passive: true })
    scope.addEventListener('pointerleave', clear)
    scope.addEventListener('pointercancel', clear)
    window.addEventListener('blur', clear)
    fine.addEventListener?.('change', clear)
    scope.addEventListener('scroll', clear, true)
    return () => {
      unsubscribe()
      clear()
      scope.removeEventListener('pointermove', move)
      scope.removeEventListener('pointerleave', clear)
      scope.removeEventListener('pointercancel', clear)
      window.removeEventListener('blur', clear)
      fine.removeEventListener?.('change', clear)
      scope.removeEventListener('scroll', clear, true)
    }
  }, [ref, selector, lightSelector])
}
