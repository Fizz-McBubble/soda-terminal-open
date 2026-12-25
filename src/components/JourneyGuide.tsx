import { createPortal } from 'react-dom'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import canArt from '../assets/generated/soda-guide-can.webp'
import { CircleHelp, ArrowRight, ArrowLeft, X } from 'lucide-react'
import { useAppLocale } from '../i18n/useAppLocale'
import type { F5HomeJourneyItem } from './F5GoldenViews'
import './JourneyGuide.css'

type GuideStep = {
  target: () => HTMLElement | null
  label: string
  description: string
  action: string
  route?: string
}

export function HomeGuide({
  list,
  steps,
  primary,
  agentCount,
  discCount,
}: {
  list: RefObject<HTMLOListElement | null>
  steps: F5HomeJourneyItem[]
  primary: { label: string; route: string }
  agentCount: number
  discCount: number
}) {
  const en = useAppLocale() === 'en'
  const scan = '/system/scanner',
    assets = '/assets',
    solo = '/development',
    team = '/loadouts/team',
    inventory = '/warehouse/discs'
  const help: Record<string, string> = en
    ? {
        [scan]:
          'On Windows, use Quick Read for your roster and gear or Screen Scan for S-Rank Discs. Already have a file? Import it directly.',
        [assets]:
          'Check one Agent you want to build and their W-Engine. If you only scanned Discs, add that Agent here.',
        [solo]:
          'Try an automatic build first. To accept either CRIT stat, choose both under Disc preferences → Main stats → Slot 4.',
        [team]:
          'Choose three Agents to share 18 Discs. Compare the swaps before saving. Your in-game gear stays as it is.',
        [inventory]:
          'Check who could use a Disc before marking it. Marking never dismantles Discs.',
      }
    : {
        [scan]: '想一起读代理人和装备，选资产快读。只扫 S 级盘，选画面扫描。已有文件也能直接导入。',
        [assets]: '先核对一名想练的代理人和音擎。只扫了盘的话，在这里补录这名代理人就够了。',
        [solo]:
          '选一名代理人，先自动配盘。想要双暴任选，在「选盘条件」的主词条里，给 4 号位同时选暴击率和暴击伤害。',
        [team]:
          '选三人一起分配 18 张盘。看清谁要换盘、谁要借盘，再保存方案。游戏里的装备不会改变。',
        [inventory]: '先看一张盘能给谁用，再决定保留或强化。补标只改标记，不会分解驱动盘。',
      }
  const path = primary.route.split(/[?#]/)[0]
  const current = steps.find((s) => path === s.path || path.startsWith(s.path + '/'))?.path
  const core = !discCount
    ? [scan, assets, solo]
    : agentCount < 3
      ? [solo, inventory, assets]
      : [team, solo, inventory]
  const order =
    current && (current !== assets || !agentCount)
      ? [current, ...core.filter((x) => x !== current)]
      : core
  const guide = order.slice(0, 3).flatMap((p) => {
    const i = steps.findIndex((s) => s.path === p)
    const item = steps[i]
    if (!item) return []
    return [
      {
        target: () =>
          list.current?.querySelector<HTMLElement>('li:nth-child(' + (i + 1) + ')') ?? null,
        label: item.label,
        description: help[p] ?? item.description,
        action: p === current ? primary.label : (en ? 'Open ' : '前往') + item.label,
        route: p === current ? primary.route : p,
      },
    ]
  })
  return <JourneyGuide label={en ? 'Quick tour' : '新手导览'} steps={guide} />
}

export function JourneyGuide({ steps, label }: { steps: GuideStep[]; label: string }) {
  const en = useAppLocale() === 'en'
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
            const destination = focusAfter.current ?? opener.current
            focusAfter.current = null
            destination?.focus({ preventScroll: true })
            destination?.scrollIntoView?.({
              block: 'nearest',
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
                  {step.route ? (
                    <Link
                      className={
                        index + 1 === steps.length
                          ? 'button button--primary'
                          : 'button button--quiet'
                      }
                      to={step.route}
                      data-guide-focus={index + 1 === steps.length ? '' : undefined}
                      onClick={close}
                    >
                      {step.action}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className={
                        index + 1 === steps.length
                          ? 'button button--primary'
                          : 'button button--quiet'
                      }
                      data-guide-focus={index + 1 === steps.length ? '' : undefined}
                      onClick={() => {
                        const destination = step.target()
                        if (destination) {
                          if (destination.tabIndex < 0) destination.tabIndex = -1
                          focusAfter.current = destination
                        }
                        close()
                      }}
                    >
                      {step.action}
                    </button>
                  )}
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
