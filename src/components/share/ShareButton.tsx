import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Download, Image as Picture, Moon, Sun, X } from 'lucide-react'
import { useI18n } from '../../i18n'
import { useSlidingIndicator } from '../../motion/useSlidingIndicator'
import type { PortraitState } from './sharePortrait'
import type { ShareSource } from './shareFacts'
import type { ShareCardTheme } from './sharePaint'
import './ShareButton.css'

/** Snapshot the active pane only when requested. No upload, tracking or extra solve. */
export function ShareButton({
  source,
  disabled = false,
}: {
  source: ShareSource
  disabled?: boolean
}) {
  const { locale } = useI18n()
  const en = locale === 'en'
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const typesRef = useRef<HTMLDivElement>(null)
  const typesIndicatorRef = useRef<HTMLSpanElement>(null)
  const themeRef = useRef<HTMLDivElement>(null)
  const themeIndicatorRef = useRef<HTMLSpanElement>(null)
  const [guide, setGuide] = useState(false)
  const [theme, setTheme] = useState<ShareCardTheme>('light')
  const [copied, setCopied] = useState(false)
  const canSwitch = source.kind === 'agent' && source.agent.discs.length > 0
  const attempt = useRef<AbortController | null>(null)
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<{ url: string; blob: Blob; state: PortraitState } | null>(null)
  const [note, setNote] = useState('')
  const previewCardRef = useRef<HTMLDivElement>(null)
  const label = en ? 'Share card' : '分享图'

  function handleCardPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const card = previewCardRef.current
    if (!card) return
    const rect = card.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const rx = (event.clientX - rect.left) / rect.width
    const ry = (event.clientY - rect.top) / rect.height
    const tiltY = ((rx - 0.5) * 16).toFixed(2)
    const tiltX = ((0.5 - ry) * 16).toFixed(2)
    card.style.setProperty('--tilt-x', `${tiltX}deg`)
    card.style.setProperty('--tilt-y', `${tiltY}deg`)
    card.style.setProperty('--foil-x', `${(rx * 100).toFixed(1)}%`)
    card.style.setProperty('--foil-y', `${(ry * 100).toFixed(1)}%`)
    card.style.setProperty('--shadow-x', `${((0.5 - rx) * 20).toFixed(1)}px`)
    card.style.setProperty('--shadow-y', `${(14 + (0.5 - ry) * 14).toFixed(1)}px`)
    card.dataset.tilting = 'true'
  }

  function resetCardTilt() {
    const card = previewCardRef.current
    if (!card) return
    delete card.dataset.tilting
    card.style.removeProperty('--tilt-x')
    card.style.removeProperty('--tilt-y')
    card.style.removeProperty('--foil-x')
    card.style.removeProperty('--foil-y')
    card.style.removeProperty('--shadow-x')
    card.style.removeProperty('--shadow-y')
  }

  useSlidingIndicator({
    containerRef: typesRef,
    indicatorRef: typesIndicatorRef,
    axis: 'both',
    activeSelector: "button[aria-pressed='true']",
    activeKey: `${open}:${locale}:${guide}`,
    enabled: open && canSwitch,
  })
  useSlidingIndicator({
    containerRef: themeRef,
    indicatorRef: themeIndicatorRef,
    axis: 'both',
    activeSelector: "button[aria-pressed='true']",
    activeKey: `${open}:${locale}:${theme}`,
    enabled: open,
  })

  useEffect(() => {
    if (!open) return
    const panel = dialog.current
    panel?.showModal()
    return () => panel?.close()
  }, [open])
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.url)
    },
    [file],
  )
  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])
  useEffect(
    () => () => {
      attempt.current?.abort()
    },
    [],
  )
  function close() {
    attempt.current?.abort()
    setOpen(false)
    setFile(null)
    setNote('')
    setCopied(false)
  }
  async function preview(
    button: HTMLButtonElement,
    asGuide = source.kind === 'agent',
    nextTheme: ShareCardTheme = theme,
  ) {
    setGuide(asGuide)
    setTheme(nextTheme)
    setCopied(false)
    setFile(null)
    attempt.current?.abort()
    const ticket = new AbortController()
    attempt.current = ticket
    const scope = button.closest('.workbench, .top10, .f5v-box-team-preview, .team-execution')
    setNote('')
    setOpen(true)
    try {
      const { renderShareCard } = await import('./renderShareCard')
      if (ticket.signal.aborted) return
      if (!scope?.isConnected || !scope.contains(button)) throw new Error('inactive')
      await renderShareCard(
        scope,
        source,
        locale,
        asGuide,
        ticket.signal,
        (blob, state) => {
          setFile({ blob, state, url: URL.createObjectURL(blob) })
          setNote('')
        },
        nextTheme,
      )
    } catch {
      if (!ticket.signal.aborted) {
        setFile(null)
        setNote(
          en
            ? 'Could not make the image. Reopen the build and try again.'
            : '未能生成图片，请重新打开方案再试。',
        )
      }
    }
  }
  async function copy() {
    const ticket = attempt.current
    if (!file || !ticket || ticket.signal.aborted) return
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file.blob })])
      if (!ticket.signal.aborted) {
        setCopied(true)
        setNote(
          en
            ? 'HD card copied — paste directly into Discord, X, or Reddit.'
            : '高清分享图已复制，可直接粘贴到 QQ / 微信 / 社区。',
        )
      }
    } catch {
      if (ticket.signal.aborted) return
      setNote(
        en ? 'Clipboard unavailable. Save the PNG instead.' : '无法访问剪贴板，可以保存图片。',
      )
    }
  }
  const message =
    file?.state === 'loading'
      ? en
        ? 'Loading portraits…'
        : '正在补齐头像…'
      : file?.state === 'slow'
        ? en
          ? 'Still loading portraits. You can save this preview now.'
          : '头像仍在加载，可以先保存当前预览。'
        : file?.state === 'partial'
          ? en
            ? 'Initials stand in for unavailable portraits.'
            : '未加载的头像已用首字代替。'
          : en
            ? 'Created locally · No account name or UID · Ready to save or paste.'
            : '本机生成，不含账户名与 UID · 可直接保存或复制晒图。'
  return (
    <>
      <button
        ref={trigger}
        className="button button--quiet soda-share"
        type="button"
        aria-haspopup="dialog"
        aria-label={label}
        title={label}
        disabled={disabled}
        onClick={(e) => void preview(e.currentTarget)}
      >
        <Picture size={15} aria-hidden="true" />
        <span>{en ? 'Share' : '分享图'}</span>
      </button>
      {open &&
        createPortal(
          <dialog
            className="soda-share-dialog"
            ref={dialog}
            aria-label={label}
            onCancel={close}
            onClick={(e) => {
              if (e.target === e.currentTarget) close()
            }}
          >
            <div className="soda-share-shell">
              <header>
                <strong>{label}</strong>
                <span className="soda-share-spec">PNG · 1080 × 1350</span>
                <button
                  type="button"
                  aria-label={en ? 'Close' : '关闭'}
                  className="soda-share-close"
                  onClick={close}
                >
                  <X size={18} />
                </button>
              </header>
              <div className="soda-share-toolbar">
                {canSwitch && (
                  <div
                    ref={typesRef}
                    className="soda-share-types"
                    role="group"
                    aria-label={en ? 'Card type' : '分享内容'}
                  >
                    <span
                      ref={typesIndicatorRef}
                      className="soda-share-types__indicator"
                      aria-hidden="true"
                    />
                    {[true, false].map((isGuide) => (
                      <button
                        type="button"
                        key={String(isGuide)}
                        aria-pressed={guide === isGuide}
                        onClick={() => {
                          if (guide !== isGuide && trigger.current)
                            void preview(trigger.current, isGuide, theme)
                        }}
                      >
                        {isGuide ? (en ? 'Build guide' : '养成建议') : en ? 'Loadout' : '六盘配装'}
                      </button>
                    ))}
                  </div>
                )}
                <div
                  ref={themeRef}
                  className="soda-share-types soda-share-themes"
                  role="group"
                  aria-label={en ? 'Card style' : '卡片风格'}
                >
                  <span
                    ref={themeIndicatorRef}
                    className="soda-share-types__indicator"
                    aria-hidden="true"
                  />
                  {(
                    [
                      ['light', Sun, en ? 'Light' : '浅色纸感'],
                      ['dark', Moon, en ? 'Dark' : '暗夜终端'],
                    ] as const
                  ).map(([mode, Icon, textLabel]) => (
                    <button
                      type="button"
                      key={mode}
                      aria-pressed={theme === mode}
                      onClick={() => {
                        if (theme !== mode && trigger.current)
                          void preview(trigger.current, guide, mode)
                      }}
                    >
                      <Icon size={13} aria-hidden="true" />
                      <span>{textLabel}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className={`soda-share-stage${theme === 'dark' ? ' is-dark' : ''}`}>
                {file ? (
                  <div
                    ref={previewCardRef}
                    className="soda-share-card-tilt"
                    onPointerMove={handleCardPointerMove}
                    onPointerLeave={resetCardTilt}
                  >
                    <img src={file.url} alt={en ? 'Share card preview' : '分享图预览'} />
                    <span className="soda-share-card-foil" aria-hidden="true" />
                  </div>
                ) : (
                  <div className="soda-share-loading" role="status">
                    <span>{note || (en ? 'Creating image…' : '生成图片中…')}</span>
                  </div>
                )}
              </div>
              {file && (
                <>
                  <small role="status">{note || message}</small>
                  {file.state !== 'loading' && (
                    <footer>
                      {typeof ClipboardItem !== 'undefined' &&
                        typeof navigator.clipboard?.write === 'function' && (
                          <button
                            type="button"
                            className={`button button--quiet soda-share-copy${copied ? ' is-copied' : ''}`}
                            onClick={() => void copy()}
                          >
                            <span className="soda-share-copy__icon" key={copied ? 'check' : 'copy'}>
                              {copied ? (
                                <Check size={15} aria-hidden="true" />
                              ) : (
                                <Copy size={15} aria-hidden="true" />
                              )}
                            </span>
                            <span>
                              {copied ? (en ? 'Copied' : '已复制') : en ? 'Copy image' : '复制图片'}
                            </span>
                          </button>
                        )}
                      <a
                        className="button button--primary"
                        href={file.url}
                        download={'Soda-Terminal-' + source.kind + '.png'}
                      >
                        <Download size={15} aria-hidden="true" />
                        <span>{en ? 'Save PNG' : '保存图片'}</span>
                      </a>
                    </footer>
                  )}
                </>
              )}
            </div>
          </dialog>,
          document.body,
        )}
    </>
  )
}
