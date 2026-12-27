import { useEffect, useLayoutEffect, useId, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useVisualMessage } from '../i18n/visualMessages'
import { fitFloatingLayer, getEffectiveZoom } from './floatingLayerGeometry'
import './ExplanationPopover.css'

/** Native top-layer disclosure: outside click, Escape and focus return stay browser-owned. */
export function ExplanationPopover({
  label,
  triggerAriaLabel,
  triggerIcon,
  title = label,
  children,
  className = '',
  align = 'end',
  minimumVisibleHeight,
  closeLabel,
  variant = 'text',
  onOpenChange,
  focusCloseOnOpen = false,
  disabled = false,
  closeSignal,
}: {
  label: string
  triggerAriaLabel?: string
  triggerIcon?: ReactNode
  title?: string
  children: ReactNode
  className?: string
  align?: 'start' | 'end'
  minimumVisibleHeight?: number
  closeLabel?: string
  variant?: 'text' | 'button'
  onOpenChange?: (open: boolean) => void
  focusCloseOnOpen?: boolean
  disabled?: boolean
  closeSignal?: unknown
}) {
  const t = useVisualMessage()
  const resolvedCloseLabel = closeLabel ?? t('ui.popover.closeDefault')
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const lastCloseSignal = useRef(closeSignal)

  useEffect(() => {
    if (lastCloseSignal.current === closeSignal) return
    lastCloseSignal.current = closeSignal
    const currentPanel = panel.current
    if (!currentPanel) return
    try {
      if (currentPanel.matches(':popover-open')) currentPanel.hidePopover()
    } catch {
      // Ignore environments without native popover support.
    }
    setOpen(false)
  }, [closeSignal])

  useLayoutEffect(() => {
    if (!open) return
    const position = () => {
      const anchor = trigger.current?.getBoundingClientRect()
      const content = panel.current
      if (!anchor || !content) return
      const scale = getEffectiveZoom(content)
      content.style.maxWidth = `${Math.max(1, window.innerWidth - 24) / scale}px`
      // Fit the rendered CSS-capped card, not its potentially much taller content.
      // Temporarily removing the fitted cap must not reset a reader's scroll position.
      const bodyScrollTop = body.current?.scrollTop ?? 0
      const bodyScrollLeft = body.current?.scrollLeft ?? 0
      content.style.maxHeight = ''
      const bounds = content.getBoundingClientRect()
      const position = fitFloatingLayer({
        anchor,
        width: bounds.width,
        height: bounds.height,
        scale,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        align,
        minimumHeight:
          minimumVisibleHeight === undefined ? undefined : minimumVisibleHeight * scale,
      })
      content.style.left = `${position.left}px`
      content.style.top = `${position.top}px`
      content.style.maxHeight = `${position.maxHeight}px`
      content.style.visibility = 'visible'
      if (body.current) {
        body.current.scrollTop = bodyScrollTop
        body.current.scrollLeft = bodyScrollLeft
      }
    }
    position()
    if (focusCloseOnOpen) close.current?.focus({ preventScroll: true })
    // Page gestures and content changes share one fit outside observer delivery.
    let resizeFrame: number | undefined
    const scheduleFit = () => {
      if (resizeFrame !== undefined) return
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = undefined
        position()
      })
    }
    const repositionOnPageScroll = (event: Event) => {
      if (event.target instanceof Element && !event.target.contains(trigger.current)) return
      scheduleFit()
    }
    const repositionOnDisclosure = (event: Event) => {
      if (event.target instanceof HTMLDetailsElement) position()
    }
    const currentPanel = panel.current
    window.addEventListener('resize', scheduleFit)
    window.addEventListener('scroll', repositionOnPageScroll, true)
    currentPanel?.addEventListener('toggle', repositionOnDisclosure, true)
    const observer = new ResizeObserver(scheduleFit)
    if (currentPanel) observer.observe(currentPanel)
    if (trigger.current) observer.observe(trigger.current)
    // The fitted card and its scrolling body can both stay capped while
    // async content (e.g. earlier release notes) replaces a direct child.
    const contentObserver = new MutationObserver((records) => {
      for (const record of records) {
        record.removedNodes.forEach((node) => {
          if (node instanceof Element) observer.unobserve(node)
        })
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) observer.observe(node)
        })
      }
      scheduleFit()
    })
    if (body.current) {
      observer.observe(body.current)
      Array.from(body.current.children).forEach((child) => observer.observe(child))
      contentObserver.observe(body.current, { childList: true })
    }
    return () => {
      window.removeEventListener('resize', scheduleFit)
      window.removeEventListener('scroll', repositionOnPageScroll, true)
      currentPanel?.removeEventListener('toggle', repositionOnDisclosure, true)
      contentObserver.disconnect()
      observer.disconnect()
      if (resizeFrame !== undefined) window.cancelAnimationFrame(resizeFrame)
    }
  }, [open, align, minimumVisibleHeight, focusCloseOnOpen])

  return (
    <span className={`explanation ${className}`}>
      <button
        className={`explanation__trigger${variant === 'button' ? ' button button--quiet' : ''}`}
        type="button"
        ref={trigger}
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={triggerAriaLabel}
        disabled={disabled}
      >
        {triggerIcon}
        <span className="explanation__label">{label}</span>
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        role="dialog"
        aria-label={title}
        className="explanation-popover"
        onToggle={(event) => {
          if (event.target !== event.currentTarget) return
          const shown = event.newState === 'open'
          setOpen(shown)
          onOpenChange?.(shown)
        }}
      >
        <header className="explanation-popover__header">
          <strong>{title}</strong>
          <button
            type="button"
            ref={close}
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label={resolvedCloseLabel}
          >
            <X aria-hidden="true" size={16} strokeWidth={1.8} />
          </button>
        </header>
        <div ref={body} className="explanation-popover__body">
          {children}
        </div>
      </div>
    </span>
  )
}
