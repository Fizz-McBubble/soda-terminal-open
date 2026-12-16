import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Globe } from 'lucide-react'
import { useI18n, type AppLocale } from '../i18n'
import { syncUrlLocaleParam } from '../i18n/locale'
import { fitFloatingLayer, getEffectiveZoom } from './floatingLayerGeometry'
import './LocaleSwitcher.css'

const localeOptions: readonly {
  value: AppLocale
  nativeLabel: string
  code: string
}[] = [
  { value: 'zh-CN', nativeLabel: '简体中文', code: 'ZH' },
  { value: 'en', nativeLabel: 'English', code: 'EN' },
]

const hasNativePopoverApi =
  typeof HTMLElement !== 'undefined' &&
  typeof (HTMLElement.prototype as { showPopover?: unknown }).showPopover === 'function' &&
  typeof (HTMLElement.prototype as { hidePopover?: unknown }).hidePopover === 'function'

function supportsNativePopover(element: HTMLDivElement | null): element is HTMLDivElement & {
  showPopover: () => void
  hidePopover: () => void
  togglePopover: () => void
} {
  return Boolean(
    hasNativePopoverApi &&
    element &&
    typeof (element as { showPopover?: unknown }).showPopover === 'function' &&
    typeof (element as { hidePopover?: unknown }).hidePopover === 'function',
  )
}

export function LocaleSwitcher() {
  const { locale, setLocale, t } = useI18n()
  const popoverId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  const closeMenu = (restoreFocus = false) => {
    const panel = panelRef.current
    if (panel) panel.style.visibility = ''
    if (supportsNativePopover(panel)) {
      try {
        if (panel.matches(':popover-open')) panel.hidePopover()
      } catch {
        // Ignore if already closed.
      }
    }
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }

  const toggleMenu = () => {
    const panel = panelRef.current
    if (supportsNativePopover(panel)) {
      panel.togglePopover()
      return
    }
    setOpen((current) => !current)
  }

  useLayoutEffect(() => {
    if (!open) return
    const position = () => {
      const anchor = triggerRef.current?.getBoundingClientRect()
      const panel = panelRef.current
      if (!anchor || !panel) return
      const scale = getEffectiveZoom(panel)
      const bounds = panel.getBoundingClientRect()
      const coords = fitFloatingLayer({
        anchor,
        width: bounds.width || 184,
        height: bounds.height || 104,
        scale,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        align: 'end',
      })
      panel.style.left = `${coords.left}px`
      panel.style.top = `${coords.top}px`
      panel.style.visibility = 'visible'
    }
    position()
    const selectedItem =
      panelRef.current?.querySelector<HTMLButtonElement>(
        '.f5v-locale-menu__item[aria-checked="true"]',
      ) ?? panelRef.current?.querySelector<HTMLButtonElement>('.f5v-locale-menu__item')
    selectedItem?.focus({ preventScroll: true })
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeMenu(true)
        return
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
      const items = Array.from(
        panelRef.current?.querySelectorAll<HTMLButtonElement>('.f5v-locale-menu__item') ?? [],
      )
      if (!items.length) return
      event.preventDefault()
      const currentIndex = items.findIndex((item) => item === document.activeElement)
      let nextIndex = 0
      if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1 + items.length) % items.length
      else if (event.key === 'ArrowUp')
        nextIndex = (currentIndex - 1 + items.length) % items.length
      else if (event.key === 'Home') nextIndex = 0
      else if (event.key === 'End') nextIndex = items.length - 1
      items[nextIndex]?.focus()
    }
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      closeMenu(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
    }
  }, [open])

  const handleSelect = (next: AppLocale) => {
    setLocale(next)
    syncUrlLocaleParam(next)
    closeMenu(true)
  }

  return (
    <span className="f5v-locale-switcher">
      <button
        ref={triggerRef}
        type="button"
        className="f5v-locale-switcher__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-label={t('locale.switcher.ariaLabel')}
        onClick={toggleMenu}
      >
        <Globe className="f5v-locale-switcher__globe" size={14} aria-hidden="true" />
        <span className="f5v-locale-switcher__label">{t('locale.switcher.short')}</span>
        <ChevronDown className="f5v-locale-switcher__chevron" size={13} aria-hidden="true" />
      </button>
      <div
        ref={panelRef}
        id={popoverId}
        popover={hasNativePopoverApi ? 'auto' : undefined}
        role="menu"
        aria-label={t('locale.switcher.ariaLabel')}
        className={`f5v-locale-menu${open ? ' is-open' : ''}`}
        onToggle={(event) => {
          const nextOpen = (event.nativeEvent as ToggleEvent).newState === 'open'
          if (!nextOpen && panelRef.current) panelRef.current.style.visibility = ''
          setOpen(nextOpen)
        }}
      >
        <div className="f5v-locale-menu__heading" role="presentation">
          {t('locale.switcher.menuHeading')}
        </div>
        <div className="f5v-locale-menu__list" role="presentation">
          {localeOptions.map((option) => {
            const active = locale === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={`f5v-locale-menu__item${active ? ' is-selected' : ''}`}
                onClick={() => handleSelect(option.value)}
              >
                <span className="f5v-locale-menu__name">{option.nativeLabel}</span>
                <span className="f5v-locale-menu__meta">
                  <span className="f5v-locale-menu__code">{option.code}</span>
                  {active ? <Check size={14} aria-hidden="true" /> : null}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </span>
  )
}
