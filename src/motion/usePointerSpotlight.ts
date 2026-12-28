import { useEffect, type RefObject } from 'react'
import { prefersReducedMotion, subscribeMotionPreference } from './motionPreference'

/** One pointer listener per scope, resolve the surface and any inset artwork together before writing styles. */
export function usePointerSpotlight(ref: RefObject<HTMLElement | null>, selector?: string) {
  useEffect(() => {
    const scope = ref.current
    if (!scope) return
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)')
    if (!fine) return
    const plane = selector ? null : scope.querySelector<HTMLElement>('[data-spotlight-plane]')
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
      plane?.style.removeProperty('--spot-x')
      plane?.style.removeProperty('--spot-y')
      delete plane?.dataset.lit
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
      if (plane) {
        if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return reset()
        // Position the gloss in the stationary plane, independently of the card's parallax.
        const box = plane.getBoundingClientRect()
        if (x >= box.left && x < box.right && y >= box.top && y < box.bottom) {
          plane.style.setProperty('--spot-x', ((100 * (x - box.left)) / box.width).toFixed(2) + '%')
          plane.style.setProperty('--spot-y', ((100 * (y - box.top)) / box.height).toFixed(2) + '%')
          if (!plane.dataset.lit) plane.dataset.lit = 'true'
        } else if (plane.dataset.lit) delete plane.dataset.lit
      }
      active = next
      // DOM coordinates are physical CSS pixels after desktop zoom. Gradients
      // use the local box, so percentages keep the highlight under the pointer.
      const rx = Math.min(1, Math.max(0, (x - rect.left) / rect.width))
      const ry = Math.min(1, Math.max(0, (y - rect.top) / rect.height))
      active.style.setProperty('--spot-x', (100 * rx).toFixed(1) + '%')
      active.style.setProperty('--spot-y', (100 * ry).toFixed(1) + '%')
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
    function reposition() {
      if (active && !frame) frame = window.requestAnimationFrame(draw)
    }
    if (plane) {
      window.addEventListener('scroll', reposition, true)
      window.addEventListener('resize', reposition)
    } else scope.addEventListener('scroll', clear, true)
    return () => {
      unsubscribe()
      clear()
      scope.removeEventListener('pointermove', move)
      scope.removeEventListener('pointerleave', clear)
      scope.removeEventListener('pointercancel', clear)
      window.removeEventListener('blur', clear)
      fine.removeEventListener?.('change', clear)
      if (plane) {
        window.removeEventListener('scroll', reposition, true)
        window.removeEventListener('resize', reposition)
      } else scope.removeEventListener('scroll', clear, true)
    }
  }, [ref, selector])
}
