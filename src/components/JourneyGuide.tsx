import { createPortal } from 'react-dom'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Link } from 'react-router-dom'
import { useRouteViewTransition } from '../motion/viewTransition'
import canArt from '../assets/generated/soda-guide-can.webp'
import { CircleHelp, ArrowRight, ArrowLeft, X } from 'lucide-react'
import { useAppLocale } from '../i18n/useAppLocale'
import './JourneyGuide.css'

type GuideStep = {
  target: () => HTMLElement | null
  destination?: () => HTMLElement | null
  label: string
  description: string
  action?: string
  link?: { component: typeof Link; to: string }
}

export function JourneyGuide({ steps, label }: { steps: GuideStep[]; label: string }) {
  const en = useAppLocale() === 'en'
  const viewTransition = useRouteViewTransition()
  const [index, setIndex] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const anchor = useRef<HTMLSpanElement>(null)
  const panel = useRef<HTMLElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const step = index === null ? undefined : steps[index]
  const focusAfter = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const modal = dialog.current
    if (!modal || index === null) return
    const target = step?.target()
    if (!target) {
      // Allow a route replacing the target to finish its layout before closing.
      let disposed = false
      queueMicrotask(() => {
        if (disposed) return
        setIndex(null)
        if (modal.open) modal.close()
      })
      return () => {
        disposed = true
      }
    }
    if (!modal.open) modal.showModal()
    panel.current?.querySelector<HTMLElement>('[data-guide-focus]')?.focus({ preventScroll: true })
    target.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    function position() {
      const card = panel.current,
        ring = anchor.current
      if (!target || !card || !ring) return
      const r = target.getBoundingClientRect()
      const w = window.innerWidth,
        h = window.innerHeight,
        edge = 12
      const top = Math.max(4, r.top - 5),
        bottom = Math.min(h - 4, r.bottom + 5)
      const spaceBelow = h - bottom - 2 * edge
      const spaceAbove = top - 2 * edge
      const below = spaceBelow >= card.scrollHeight || spaceBelow >= spaceAbove
      const maxHeight = Math.max(100, below ? spaceBelow : spaceAbove)
      Object.assign(ring.style, {
        left: r.left - 5 + 'px',
        top: top + 'px',
        width: r.width + 10 + 'px',
        height: Math.max(0, bottom - top) + 'px',
      })
      card.style.maxHeight = maxHeight + 'px'
      const left = Math.min(
        w - card.offsetWidth - edge,
        Math.max(edge, r.left + (r.width - card.offsetWidth) / 2),
      )
      card.style.left = left + 'px'
      card.style.top =
        Math.min(
          h - card.offsetHeight - edge,
          Math.max(edge, below ? bottom + edge : top - edge - card.offsetHeight),
        ) + 'px'
    }
    panel.current?.scrollTo?.(0, 0)
    position()
    const observer =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(position)
    observer?.observe(target)
    if (panel.current) observer?.observe(panel.current)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [index, step])
  function close() {
    // Native close is queued. A progress update can otherwise reopen the
    // dialog before that event arrives and leave an empty modal over the page.
    setIndex(null)
    dialog.current?.close()
  }
  if (!steps.length) return null
  const last = index !== null && index + 1 === steps.length
  const appearance = {
    className: last ? 'button button--primary' : 'button button--quiet',
    'data-guide-focus': last ? '' : undefined,
  }
  return (
    <>
      <button
        ref={opener}
        className="journey-guide-start"
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          focusAfter.current = null
          setIndex(0)
        }}
      >
        <CircleHelp aria-hidden="true" size={15} />
        {label}
      </button>
      {createPortal(
        <dialog
          ref={dialog}
          className="journey-guide"
          aria-labelledby="journey-guide-title"
          aria-describedby="journey-guide-copy"
          onClick={(e) => {
            if (e.target === e.currentTarget) close()
          }}
          onCancel={(event) => {
            event.preventDefault()
            close()
          }}
          onClose={(event) => {
            if (event.currentTarget.open) return
            setIndex(null)
            const selected = focusAfter.current
            const destination = selected?.isConnected ? selected : opener.current
            focusAfter.current = null
            destination?.focus({ preventScroll: true })
            destination?.scrollIntoView?.({
              block: selected?.isConnected ? 'center' : 'nearest',
              inline: 'nearest',
              behavior: 'instant',
            })
          }}
        >
          {step && index !== null && (
            <>
              <span className="journey-guide__spot" aria-hidden="true" ref={anchor} />
              <section ref={panel} className="journey-guide__card">
                <header className="journey-guide__header">
                  <img src={canArt} width="128" height="72" alt="" decoding="async" />
                  <div className="journey-guide__progress">
                    <span>
                      {label} · {index + 1} / {steps.length}
                    </span>
                    <div className="journey-guide__ticks" aria-hidden="true">
                      {steps.map((_, i) => (
                        <span key={i} className={i <= index ? 'is-lit' : ''} />
                      ))}
                    </div>
                  </div>
                  <button className="journey-guide__close" type="button" onClick={close}>
                    {en ? 'Skip' : '跳过'}
                    <X size={14} aria-hidden="true" />
                  </button>
                </header>
                <div className="journey-guide__body" aria-live="polite" aria-atomic="true">
                  <h3 id="journey-guide-title">{step.label}</h3>
                  <p id="journey-guide-copy">{step.description}</p>
                </div>
                <div className="journey-guide__controls">
                  {index > 0 && (
                    <button
                      type="button"
                      className="button button--quiet"
                      onClick={() => setIndex(index - 1)}
                    >
                      <ArrowLeft size={14} aria-hidden="true" />
                      {en ? 'Back' : '上一步'}
                    </button>
                  )}
                  {step.action &&
                    (step.link ? (
                      <step.link.component
                        {...appearance}
                        to={step.link.to}
                        onClick={close}
                        viewTransition={viewTransition}
                      >
                        {step.action}
                      </step.link.component>
                    ) : (
                      <button
                        type="button"
                        {...appearance}
                        onClick={() => {
                          const destination = step.destination?.() ?? step.target()
                          if (destination) {
                            if (destination.tabIndex < 0) destination.tabIndex = -1
                            focusAfter.current = destination
                          }
                          close()
                        }}
                      >
                        {step.action}
                      </button>
                    ))}
                  {index + 1 < steps.length && (
                    <button
                      type="button"
                      data-guide-focus=""
                      className="button button--primary"
                      onClick={() => setIndex(index + 1)}
                    >
                      {en ? 'Next' : '下一步'}
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </section>
            </>
          )}
        </dialog>,
        document.body,
      )}
    </>
  )
}
