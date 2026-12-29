// A new observation reports the viewport's first box after style and layout, before
// paint. The viewport exists even when a lazy route has no measurable content yet.
export function afterRouteLayout(apply: () => void) {
  if (typeof ResizeObserver !== 'function') {
    const frame = window.requestAnimationFrame(apply)
    return () => window.cancelAnimationFrame(frame)
  }
  let active = true
  const observer = new ResizeObserver(() => {
    if (!active) return
    cancel()
    apply()
  })
  function cancel() {
    active = false
    observer.disconnect()
  }
  observer.observe(document.documentElement)
  return cancel
}
