import { useId, useLayoutEffect, useRef, useState } from 'react'
import { fitFloatingLayer, getEffectiveZoom } from '../../components/floatingLayerGeometry'
import { useI18n } from '../../i18n'
import type { DiscFact } from './types'
import { DevelopmentDiscCard } from './DevelopmentDiscCard'

export function DiscStatComparisonDisclosure(props: {
  before: DiscFact
  after: DiscFact
  baselineLabel: string
}) {
  const { t } = useI18n()
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    if (!open) return
    const control = trigger.current
    const card = control?.closest('.comparison-disc-result')
    const layer = panel.current
    if (!control || !card || !layer) return
    const minimumHeight = 140
    if (window.innerHeight - control.getBoundingClientRect().bottom < minimumHeight) {
      control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    }
    const position = () => {
      const anchor = card.getBoundingClientRect()
      const button = control.getBoundingClientRect()
      if (
        button.bottom <= 0 ||
        button.top >= window.innerHeight ||
        button.right <= 0 ||
        button.left >= window.innerWidth
      ) {
        layer.hidePopover?.()
        return
      }
      const scale = getEffectiveZoom(layer)
      const fitted = fitFloatingLayer({
        anchor: { left: anchor.left, right: anchor.right, top: button.top, bottom: button.bottom },
        width: anchor.width,
        height: Math.max(1, layer.scrollHeight * scale),
        minimumHeight,
        scale,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      })
      layer.style.left = `${fitted.left}px`
      layer.style.top = `${fitted.top}px`
      layer.style.width = `${fitted.width}px`
      layer.style.maxHeight = `${fitted.maxHeight}px`
    }
    position()
    const onScroll = (event: Event) => {
      if (event.target instanceof Element && !event.target.contains(control)) return
      position()
    }
    window.addEventListener('resize', position)
    window.addEventListener('scroll', onScroll, true)
    const observer = new ResizeObserver(position)
    observer.observe(card)
    if (layer.firstElementChild) observer.observe(layer.firstElementChild)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', onScroll, true)
      observer.disconnect()
    }
  }, [open])

  return (
    <span className="disc-comparison-popover">
      <button
        ref={trigger}
        className="explanation__trigger button button--quiet"
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('discCard.compareOriginalAria', { slot: props.after.slot })}
      >
        {open ? t('discCard.collapseOriginal') : t('discCard.compareOriginal')}
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        role="dialog"
        aria-label={t('discCard.compareOriginalDialogAria', {
          baseline: props.baselineLabel,
          slot: props.after.slot,
        })}
        className="disc-comparison-layer"
        onToggle={(event) => setOpen(event.newState === 'open')}
      >
        <DevelopmentDiscCard disc={props.before} conflictContext="comparison" />
      </div>
    </span>
  )
}
