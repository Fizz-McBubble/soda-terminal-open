import type { KeyboardEvent } from 'react'

export function scrollScannerFromInitialHeading(
  event: KeyboardEvent<HTMLElement>,
  owner: HTMLElement | null,
) {
  if (!(event.target instanceof HTMLElement)) return
  if (!event.target.matches('h1[tabindex="-1"]')) return
  if (!owner || event.currentTarget !== owner) return
  const maxScrollTop = Math.max(0, owner.scrollHeight - owner.clientHeight)
  const pageStep = Math.max(40, Math.round(owner.clientHeight * 0.9))
  let nextTop: number | null = null
  switch (event.key) {
    case 'PageDown':
      nextTop = owner.scrollTop + pageStep
      break
    case 'PageUp':
      nextTop = owner.scrollTop - pageStep
      break
    case 'ArrowDown':
      nextTop = owner.scrollTop + 40
      break
    case 'ArrowUp':
      nextTop = owner.scrollTop - 40
      break
    case 'Home':
      nextTop = 0
      break
    case 'End':
      nextTop = maxScrollTop
      break
    case ' ':
      nextTop = owner.scrollTop + (event.shiftKey ? -pageStep : pageStep)
      break
  }
  if (nextTop === null) return
  event.preventDefault()
  owner.scrollTop = Math.max(0, Math.min(maxScrollTop, nextTop))
}
