import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import {
  warehouseActionRowHeight,
  warehouseActionMobileRowHeight,
} from './warehouseActionListConfig'

export function focusDiscList(
  workbench: HTMLElement | null,
  request: RefObject<'return' | 'clear' | null>,
) {
  if (!request.current) return
  const clearing = request.current === 'clear'
  const list = workbench?.querySelector('.warehouse-action-list__body')
  const selected = list?.querySelector<HTMLElement>('button[aria-pressed="true"]')
  // A return may need to wait for virtualization. Clearing can leave no rows.
  if (!clearing && !selected) return
  const target =
    selected ??
    list?.querySelector<HTMLElement>('[tabindex="0"]') ??
    workbench?.querySelector<HTMLElement>('.warehouse-analysis-filters [role="combobox"]')
  request.current = null
  target?.focus({ preventScroll: true })
  target?.scrollIntoView?.({ block: clearing ? 'nearest' : 'center', behavior: 'instant' })
}

export function useWarehouseRowHeight(listElement: HTMLElement | null) {
  const [narrowRows, setNarrowRows] = useState(
    () => window.matchMedia?.('(max-width: 760px)').matches ?? false,
  )
  useLayoutEffect(() => {
    const media = window.matchMedia?.('(max-width: 760px)')
    const update = () => {
      const listWidth = listElement?.clientWidth ?? Number.POSITIVE_INFINITY
      setNarrowRows(Boolean(media?.matches) || listWidth <= 760)
    }
    update()
    media?.addEventListener?.('change', update)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    if (listElement && observer) observer.observe(listElement)
    return () => {
      media?.removeEventListener?.('change', update)
      observer?.disconnect()
    }
  }, [listElement])
  return narrowRows ? warehouseActionMobileRowHeight : warehouseActionRowHeight
}

// An explicit disc link can land outside the virtual window. Ordinary tab switches
// keep the saved scroll position. Never move focus or chase subsequent scrolling.
export function useRevealLinkedDisc(
  body: RefObject<HTMLDivElement | null>,
  incomingId: string | null,
  index: number,
  rowHeight: number,
  rememberPosition: (top: number) => void,
) {
  const revealed = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (!incomingId) {
      revealed.current = null
      return
    }
    const list = body.current
    if (index < 0 || !list?.clientHeight || revealed.current === incomingId) return
    revealed.current = incomingId
    const top = index * rowHeight
    if (top < list.scrollTop || top + rowHeight > list.scrollTop + list.clientHeight) {
      list.scrollTo({
        top: Math.max(0, top - (list.clientHeight - rowHeight) / 2),
        behavior: 'instant',
      })
      rememberPosition(list.scrollTop)
    }
  }, [body, incomingId, index, rowHeight, rememberPosition])
}
